from notifications.services import NotificationService
from emails.services import EmailService
from rest_framework import viewsets, generics, status, filters, throttling
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from rest_framework_simplejwt.exceptions import TokenError

from django.db.models import Count, Sum, Q
from django.utils import timezone
from django.core.cache import cache
from django.core.mail import send_mail
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from datetime import timedelta
from .services import EmployeeLimitService
from .models import (
    Company, PricingPlan, SubscriptionFeature, Subscription, Payment, User,
    AuditLog, ActivityLog, CompanyBlockLog,
    EmailTemplate, TrialRequest, DemoRequest, UpgradeRequest, TrialExtensionRequest, SubscriptionHistory,
    CompanySettings, SystemSettings, DiscountCoupon, Invoice, InvoiceItem,
    SubscriptionHistory, RenewalHistory, FeatureAccess, SYSTEM_PLAN_SLUGS,
    PLAN_CORE, PLAN_BUSINESS_SUITE, PLAN_TRIAL
)
from rest_framework.exceptions import ValidationError
from .serializers import (
    CompanySerializer, CompanySettingsSerializer, PricingPlanSerializer,
    SubscriptionFeatureSerializer, SubscriptionSerializer, PaymentSerializer,
    UserSerializer, UserCreateSerializer, AuditLogSerializer, ActivityLogSerializer,
    CompanyBlockLogSerializer,
    EmailTemplateSerializer, TrialRequestSerializer, DemoRequestSerializer,
    UpgradeRequestSerializer, TrialExtensionRequestSerializer, SystemSettingsSerializer,
    SuperAdminDashboardSerializer, ChangePasswordSerializer, DiscountCouponSerializer,
    InvoiceSerializer, SubscriptionHistorySerializer, RenewalHistorySerializer,
    FeatureAccessSerializer
)


class LoginRateThrottle(throttling.AnonRateThrottle):
    rate = '5/minute'
    scope = 'login'


class AuthTokenObtainPairView(TokenObtainPairView):
    """Custom login endpoint with role validation and audit logging."""
    throttle_classes = [LoginRateThrottle]

    def post(self, request, *args, **kwargs):
        login_type = request.data.get('login_type', 'company')  # 'platform' or 'company'
        email = request.data.get('email', '')
        ip_address = self.get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')[:512]

        # Try to find user before authentication to check role
        try:
            user = User.objects.get(email=email.lower())
        except User.DoesNotExist:
            # Log failed login attempt
            AuditLog.objects.create(
                action='login',
                entity_type='auth',
                description=f'Failed login attempt for {email} - user does not exist (login_type: {login_type})',
                ip_address=ip_address,
                user_agent=user_agent
            )
            return Response(
                {'detail': 'Invalid credentials. Please check your email and password.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Validate role against login type
        if login_type == 'platform' and not user.is_platform_owner:
            AuditLog.objects.create(
                user=user,
                action='login',
                entity_type='auth',
                description=f'Platform login attempted by non-platform user: {email} (role: {user.role})',
                ip_address=ip_address,
                user_agent=user_agent
            )
            return Response(
                {'detail': 'This login is for Platform Owners only. Please use the Company Login.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if login_type == 'company' and user.is_platform_owner:
            AuditLog.objects.create(
                user=user,
                action='login',
                entity_type='auth',
                description=f'Company login attempted by platform owner: {email}',
                ip_address=ip_address,
                user_agent=user_agent
            )
            return Response(
                {'detail': 'Platform Owners must use the Platform Owner Login.'},
                status=status.HTTP_403_FORBIDDEN
            )


        # Check if user is active
        if not user.is_active:
            AuditLog.objects.create(
                user=user,
                action='login',
                entity_type='auth',
                description=f'Inactive user login attempt: {email}',
                ip_address=ip_address,
                user_agent=user_agent
            )
            return Response(
                {'detail': 'Your account is inactive. Please contact support.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Proceed with JWT authentication
        response = super().post(request, *args, **kwargs)

        if response.status_code == 200:
            # Log successful login
            user.last_login_ip = ip_address
            user.save(update_fields=['last_login_ip'])

            AuditLog.objects.create(
                user=user,
                company=user.company,
                action='login',
                entity_type='auth',
                description=f'Successful {login_type} login from IP: {ip_address}',
                ip_address=ip_address,
                user_agent=user_agent
            )

            # Add user data to response — use the canonical UserSerializer
            # so login payload is always in sync with /accounts/users/me/
            from .serializers import UserSerializer as _UserSerializer
            response.data['user'] = _UserSerializer(user).data

        return response

    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR')


class LogoutView(generics.GenericAPIView):
    """Logout endpoint that blacklists the refresh token."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()

            # Log logout
            AuditLog.objects.create(
                user=request.user,
                company=request.user.company,
                action='logout',
                entity_type='auth',
                description='User logged out successfully',
                ip_address=self.get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:512]
            )

            return Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)
        except TokenError:
            return Response({'detail': 'Invalid or expired token.'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR')


class PasswordResetRequestView(generics.GenericAPIView):
    """
    Forgot Password workflow — Company Admins only.

    Requirements:
    1. Only works for company_admin role.
    2. Returns a specific error if email is not found (not silent).
    3. Returns a specific error if the account is not a company_admin.
    4. Generates a secure temporary password, hashed via set_password().
    5. Invalidates all existing JWT sessions (force logout).
    6. Sends the temp password via EmailService (SMTP).
    7. Returns a specific success message.
    8. Never stores plaintext passwords.
    """
    permission_classes = [AllowAny]
    throttle_classes = [throttling.AnonRateThrottle]

    def post(self, request):
        from django.utils.crypto import get_random_string
        from emails.services import EmailService

        email = request.data.get('email', '').strip().lower()
        if not email:
            return Response(
                {'detail': 'Email is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # ── Step 1: Check if email exists ─────────────────────────────────────
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {'detail': 'This email address is not registered with InsightFlow.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # ── Step 2: Verify the account is a Company Admin ─────────────────────
        if user.role != 'company_admin':
            return Response(
                {'detail': 'Password recovery is not available for this account.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # ── Step 3: Generate a secure temporary password ──────────────────────
        # Combine letters + digits for readability; 12 chars is strong enough
        # for a temporary credential that must be changed immediately.
        temp_password = get_random_string(
            length=12,
            allowed_chars='abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
        )

        # ── Step 4: Hash the new password and save it ─────────────────────────
        # set_password() uses Django's PBKDF2 hasher — never stored in plaintext.
        # The previous password becomes invalid immediately after this save.
        user.set_password(temp_password)
        user.save(update_fields=['password'])

        # ── Step 5: Force logout — invalidate all existing JWT sessions ───────
        # Blacklist all outstanding refresh tokens for this user so that any
        # currently logged-in session is immediately invalidated.
        try:
            from rest_framework_simplejwt.token_blacklist.models import (
                OutstandingToken, BlacklistedToken
            )
            outstanding_tokens = OutstandingToken.objects.filter(user=user)
            for token in outstanding_tokens:
                BlacklistedToken.objects.get_or_create(token=token)
        except Exception as token_err:
            # Token blacklisting is best-effort; do not abort the reset if it fails.
            import logging
            logging.getLogger(__name__).warning(
                f"Could not blacklist tokens for user {user.id}: {token_err}"
            )

        # ── Step 6: Send the temporary password via EmailService ──────────────
        try:
            from django.conf import settings as django_settings
            EmailService.send_email(
                company=getattr(user, 'company', None),
                recipient=user.email,
                email_type='password_reset',
                context={
                    'show_credentials': True,
                    'show_security_notice': True,
                    'owner_name': user.get_full_name() or user.email,
                    'username': user.email,
                    'temp_password': temp_password,
                    'subject': 'Your Temporary Password — InsightFlow',
                    'cta_url': f"{django_settings.FRONTEND_URL}/company/login",
                    'cta_text': 'Login with Temporary Password',
                }
            )
        except Exception as email_err:
            import logging
            logging.getLogger(__name__).error(
                f"Failed to send temporary password email to {user.email}: {email_err}"
            )
            # If email fails, revert is not possible (password already changed).
            # Return a server error so the user knows to contact support.
            return Response(
                {'detail': 'Password was reset but the email could not be delivered. Please contact support.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # ── Step 7: Audit log ─────────────────────────────────────────────────
        try:
            AuditLog.objects.create(
                user=user,
                action='update',
                entity_type='auth',
                description=f'Temporary password generated and sent to {email} (company_admin)',
                ip_address=self.get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:512]
            )
        except Exception:
            pass  # Audit logging must never block the response

        # ── Step 8: Return the exact success message ──────────────────────────
        return Response(
            {
                'detail': (
                    'Your email has been verified successfully. '
                    'A new temporary password has been sent to your registered email address. '
                    'Please log in using the temporary password and change it immediately from your profile.'
                ),
                'success': True,
            },
            status=status.HTTP_200_OK
        )

    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR')


class ChangePasswordView(generics.GenericAPIView):
    """Change password for authenticated user."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.check_password(serializer.validated_data['old_password']):
            return Response({'old_password': 'Wrong password.'}, status=status.HTTP_400_BAD_REQUEST)

        new_password = serializer.validated_data['new_password']

        # Validate password complexity
        has_upper = any(c.isupper() for c in new_password)
        has_lower = any(c.islower() for c in new_password)
        has_digit = any(c.isdigit() for c in new_password)
        has_special = any(c in '!@#$%^&*()_+-=[]{}|;:,.<>?' for c in new_password)

        if not (has_upper and has_lower and has_digit and has_special):
            return Response({
                'detail': 'Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character.'
            }, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save()

        # Log password change
        AuditLog.objects.create(
            user=user,
            action='update',
            entity_type='auth',
            description='Password changed successfully',
            ip_address=self.get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', '')[:512]
        )

        return Response({'detail': 'Password changed successfully.'}, status=status.HTTP_200_OK)

    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR')


class IsPlatformOwnerPermission(IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.is_platform_owner


class IsCompanyAdminPermission(IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and (request.user.is_company_admin or request.user.is_platform_owner)


class IsCompanyUserPermission(IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and (request.user.is_company_user or request.user.is_platform_owner)


class TenantIsolationMixin:
    """Mixin to ensure company users can only access their own company's data."""
    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.is_platform_owner:
            return queryset
        if user.is_company_user and user.company:
            return queryset.filter(company=user.company)
        return queryset.none()


class CompanyViewSet(viewsets.ModelViewSet):
    serializer_class = CompanySerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'email', 'gst_number', 'city', 'state']
    ordering_fields = ['created_at', 'name', 'status', 'expiry_date']

    def get_queryset(self):
        return Company.objects.all().annotate(user_count=Count('users')).order_by('-created_at')

    def perform_create(self, serializer):
        admin_pwd = serializer.validated_data.pop('admin_password', None)
        plan_id = serializer.validated_data.pop('plan_id', None)
        owner_name = serializer.validated_data.pop('owner_name', None)
        company = serializer.save(created_by=self.request.user, updated_by=self.request.user)

        # Apply the selected subscription plan (overrides signal default)
        if plan_id:
            try:
                selected_plan = PricingPlan.objects.get(id=plan_id)
                sub = company.subscription  # created by post_save signal
                sub.plan = selected_plan
                sub.has_inventory = selected_plan.has_inventory
                sub.has_analytics = selected_plan.has_analytics
                sub.save()
            except (PricingPlan.DoesNotExist, Subscription.DoesNotExist):
                pass

        # Create the company admin user automatically
        if company.email:
            import random
            import string
            pwd = admin_pwd or ''.join(random.choices(string.ascii_letters + string.digits, k=10))

            if not User.objects.filter(email=company.email).exists():
                User.objects.create_user(
                    email=company.email,
                    role='company_admin',
                    company=company,
                    first_name=owner_name or company.name,
                    password=pwd
                )

                # ── Email 1: Welcome (no password) ───────────────────────────────
                try:
                    from django.conf import settings as django_settings
                    from emails.services import EmailService
                    import logging as _logging
                    _log = _logging.getLogger(__name__)

                    plan_name = (
                        company.subscription.plan.name
                        if hasattr(company, 'subscription') and company.subscription.plan
                        else 'Standard'
                    )
                    login_url = f"{django_settings.FRONTEND_URL}/company/login"

                    EmailService.send_email(
                        company=company,
                        recipient=company.email,
                        email_type='welcome',
                        context={
                            'company_name': company.name,
                            'owner_name': owner_name or company.name,
                            'username': company.email,
                            'plan_name': plan_name,
                            'status': company.status,
                            'date_created': company.created_at.strftime('%Y-%m-%d'),
                            'cta_url': login_url,
                            'cta_text': 'Go to Login',
                        }
                    )
                except Exception as _e:
                    import logging as _logging
                    _logging.getLogger(__name__).error(
                        f"Welcome email failed for new company {company.email}: {_e}"
                    )

                # ── Email 2: Login Credentials (separate, clearly identified) ────
                try:
                    from django.conf import settings as django_settings
                    from emails.services import EmailService
                    login_url = f"{django_settings.FRONTEND_URL}/company/login"

                    EmailService.send_email(
                        company=company,
                        recipient=company.email,
                        email_type='password_reset',
                        context={
                            'owner_name': owner_name or company.name,
                            'username': company.email,
                            'temp_password': pwd,
                            'show_credentials': True,
                            'show_security_notice': True,
                            'cta_url': login_url,
                            'cta_text': 'Login to InsightFlow',
                            'subject': 'Your InsightFlow Login Credentials',
                        }
                    )
                except Exception as _e:
                    import logging as _logging
                    _logging.getLogger(__name__).error(
                        f"Credentials email failed for new company {company.email}: {_e}"
                    )

        return company


    def perform_update(self, serializer):
        owner_name = serializer.validated_data.pop('owner_name', None)
        company = serializer.save(updated_by=self.request.user)
        if owner_name:
            admin = company.users.filter(role='company_admin').first()
            if admin:
                admin.first_name = owner_name
                admin.save(update_fields=['first_name'])

    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        company = self.get_object()
        company.status = 'active'
        company.is_active = True
        company.status_reason = ''
        company.status_updated_at = timezone.now()
        company.status_updated_by = request.user
        company.save()
        CompanyBlockLog.objects.create(company=company, action='activate', performed_by=request.user)
        
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=company,
                recipient=company.email,
                email_type='account_activated',
                context={
                    'company_name': company.name,
                    'cta_url': 'http://localhost:3000/login',
                    'cta_text': 'Login to InsightFlow',
                    'subject': 'Your Company Account Has Been Activated'
                }
            )
        except Exception:
            pass
            
        return Response({'status': 'company activated'})

    @action(detail=True, methods=['post'])
    def suspend(self, request, pk=None):
        company = self.get_object()
        reason = request.data.get('reason', '').strip()
        if not reason:
            return Response({'error': 'A reason is required to suspend a company.'}, status=400)
            
        company.status = 'suspended'
        company.is_active = False
        company.status_reason = reason
        company.status_updated_at = timezone.now()
        company.status_updated_by = request.user
        company.save()
        CompanyBlockLog.objects.create(company=company, action='suspend', performed_by=request.user, reason=reason)
        
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=company,
                recipient=company.email,
                email_type='account_suspended',
                context={
                    'company_name': company.name,
                    'subject': 'Your Company Account Has Been Suspended'
                }
            )
        except Exception:
            pass
            
        return Response({'status': 'company suspended'})

    @action(detail=True, methods=['post'])
    def block(self, request, pk=None):
        company = self.get_object()
        reason = request.data.get('reason', '').strip()
        if not reason:
            return Response({'error': 'A reason is required to block a company.'}, status=400)
            
        company.status = 'blocked'
        company.is_active = False
        company.status_reason = reason
        company.status_updated_at = timezone.now()
        company.status_updated_by = request.user
        company.save()
        CompanyBlockLog.objects.create(company=company, action='block', performed_by=request.user, reason=reason)
        
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=company,
                recipient=company.email,
                email_type='account_blocked',
                context={
                    'company_name': company.name,
                    'subject': 'Your Company Account Has Been Blocked'
                }
            )
        except Exception:
            pass
            
        return Response({'status': 'company blocked'})

    @action(detail=True, methods=['post'])
    def unblock(self, request, pk=None):
        company = self.get_object()
        company.status = 'active'
        company.is_active = True
        company.status_reason = ''
        company.status_updated_at = timezone.now()
        company.status_updated_by = request.user
        company.save()
        CompanyBlockLog.objects.create(company=company, action='unblock', performed_by=request.user)
        
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=company,
                recipient=company.email,
                email_type='account_unblocked',
                context={
                    'company_name': company.name,
                    'cta_url': 'http://localhost:3000/login',
                    'cta_text': 'Login to InsightFlow',
                    'subject': 'Your Company Account Has Been Unblocked'
                }
            )
        except Exception:
            pass
            
        return Response({'status': 'company unblocked'})

    @action(detail=True, methods=['post'])
    def enable_inventory(self, request, pk=None):
        company = self.get_object()
        try:
            sub = company.subscription
            sub.has_inventory = True
            sub.save()
            return Response({'status': 'inventory enabled'})
        except Subscription.DoesNotExist:
            return Response({'error': 'No subscription found'}, status=404)

    @action(detail=True, methods=['post'])
    def disable_inventory(self, request, pk=None):
        company = self.get_object()
        try:
            sub = company.subscription
            sub.has_inventory = False
            sub.save()
            return Response({'status': 'inventory disabled'})
        except Subscription.DoesNotExist:
            return Response({'error': 'No subscription found'}, status=404)

    @action(detail=True, methods=['post'])
    def enable_analytics(self, request, pk=None):
        company = self.get_object()
        try:
            sub = company.subscription
            sub.has_analytics = True
            sub.save()
            return Response({'status': 'analytics enabled'})
        except Subscription.DoesNotExist:
            return Response({'error': 'No subscription found'}, status=404)

    @action(detail=True, methods=['post'])
    def disable_analytics(self, request, pk=None):
        company = self.get_object()
        try:
            sub = company.subscription
            sub.has_analytics = False
            sub.save()
            return Response({'status': 'analytics disabled'})
        except Subscription.DoesNotExist:
            return Response({'error': 'No subscription found'}, status=404)

    @action(detail=True, methods=['get'])
    def block_logs(self, request, pk=None):
        company = self.get_object()
        logs = CompanyBlockLog.objects.filter(company=company).order_by('-created_at')
        serializer = CompanyBlockLogSerializer(logs, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'], url_path='settings')
    def get_company_settings(self, request, pk=None):
        company = self.get_object()
        settings, _ = CompanySettings.objects.get_or_create(company=company)
        serializer = CompanySettingsSerializer(settings)
        return Response(serializer.data)

    @action(detail=True, methods=['put', 'patch'])
    def update_settings(self, request, pk=None):
        company = self.get_object()
        settings, _ = CompanySettings.objects.get_or_create(company=company)
        serializer = CompanySettingsSerializer(settings, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class PricingPlanViewSet(viewsets.ModelViewSet):
    serializer_class = PricingPlanSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description', 'plan_type']
    ordering_fields = ['display_order', 'price_monthly', 'name', 'created_at']

    def get_queryset(self):
        return PricingPlan.objects.filter(slug__in=SYSTEM_PLAN_SLUGS).prefetch_related('features').order_by('display_order', 'price_monthly')

    def create(self, request, *args, **kwargs):
        from rest_framework.response import Response
        from rest_framework import status
        return Response({"error": "Plan creation is disabled. The system only supports official plans."}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    def destroy(self, request, *args, **kwargs):
        from rest_framework.response import Response
        from rest_framework import status
        return Response({"error": "System plans cannot be deleted."}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    def get_permissions(self):
        # Public endpoint: no auth required
        if getattr(self, 'action', None) == 'public':
            return [AllowAny()]
        # Read-only actions: any authenticated user (company users need to see plans on Subscription page)
        if getattr(self, 'action', None) in ['list', 'retrieve']:
            return [IsAuthenticated()]
        # All write actions (create, update, delete, activate, deactivate, reorder): Platform Owner only
        return [IsPlatformOwnerPermission()]

    @action(detail=False, methods=['get'], permission_classes=[AllowAny], url_path='public')
    def public(self, request):
        """Public endpoint — returns only active, published plans. No auth required."""
        plans = PricingPlan.objects.filter(
            status='active', is_active=True, slug__in=SYSTEM_PLAN_SLUGS
        ).prefetch_related('features').order_by('display_order', 'price_monthly')
        serializer = self.get_serializer(plans, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        plan = self.get_object()
        plan.is_active = True
        plan.status = 'active'
        plan.save(update_fields=['is_active', 'status'])
        return Response({'status': 'plan activated', 'plan': plan.name})

    @action(detail=True, methods=['post'])
    def deactivate(self, request, pk=None):
        plan = self.get_object()
        plan.is_active = False
        plan.status = 'inactive'
        plan.save(update_fields=['is_active', 'status'])
        return Response({'status': 'plan deactivated', 'plan': plan.name})

    @action(detail=False, methods=['post'])
    def reorder(self, request):
        """Bulk reorder: expects [{id: uuid, display_order: int}, ...]"""
        items = request.data.get('items', [])
        for item in items:
            PricingPlan.objects.filter(id=item.get('id')).update(display_order=item.get('display_order', 0))
        return Response({'status': 'reordered'})


class SubscriptionFeatureViewSet(viewsets.ModelViewSet):
    serializer_class = SubscriptionFeatureSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'plan__name']
    ordering_fields = ['display_order', 'name']

    def get_queryset(self):
        queryset = SubscriptionFeature.objects.select_related('plan').order_by('display_order', 'name')
        plan_id = self.request.query_params.get('plan')
        if plan_id:
            queryset = queryset.filter(plan_id=plan_id)
        return queryset


class SubscriptionViewSet(viewsets.ModelViewSet):
    serializer_class = SubscriptionSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company__name', 'plan__name']
    ordering_fields = ['created_at', 'end_date', 'status']

    def get_permissions(self):
        # The 'me' action is available to any authenticated company user.
        # Without this override, DRF's default get_permissions() always uses
        # the class-level IsPlatformOwnerPermission, ignoring the @action's
        # per-action permission_classes kwarg.
        if getattr(self, 'action', None) == 'me':
            return [IsAuthenticated()]
        return [IsPlatformOwnerPermission()]

    def get_queryset(self):
        return Subscription.objects.select_related('company', 'plan').order_by('-created_at')

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def me(self, request):
        if request.user.is_platform_owner:
            return Response({'error': 'Platform owners do not have a personal company subscription.'}, status=status.HTTP_400_BAD_REQUEST)
        if not getattr(request.user, 'company', None):
            return Response({'error': 'No company associated'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            sub = request.user.company.subscription
            return Response(SubscriptionSerializer(sub).data)
        except Subscription.DoesNotExist:
            return Response({'error': 'No subscription found'}, status=status.HTTP_404_NOT_FOUND)

    # ── Business Rule: Sync company status with subscription state ────────────
    @staticmethod
    def _sync_company_status(company, sub_status):
        """Apply subscription lifecycle → company status.
        Blocked companies are NEVER automatically changed.
        """
        if company.status == 'blocked':
            return
        mapping = {
            'trial':     ('trial',     True),
            'active':    ('active',    True),
            'expired':   ('expired',   False),
            'suspended': ('suspended', False),
        }
        new_status, new_active = mapping.get(sub_status, (company.status, company.is_active))
        company.status = new_status
        company.is_active = new_active
        company.save(update_fields=['status', 'is_active'])

    @action(detail=True, methods=['post'])
    def assign(self, request, pk=None):
        """Assign a plan to a company's subscription. Trial → Active if paid plan assigned."""
        subscription = self.get_object()
        plan_id = request.data.get('plan_id')
        billing_cycle = request.data.get('billing_cycle', 'monthly')
        if not plan_id:
            return Response({'error': 'plan_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            plan = PricingPlan.objects.get(id=plan_id)
        except PricingPlan.DoesNotExist:
            return Response({'error': 'Plan not found'}, status=status.HTTP_404_NOT_FOUND)

        subscription.plan = plan
        subscription.billing_cycle = billing_cycle
        subscription.has_inventory = plan.has_inventory
        subscription.has_analytics = plan.has_analytics

        # Determine new sub status: paid plan → active, free plan stays trial
        is_paid = (plan.price_monthly > 0 or plan.price_yearly > 0)
        if is_paid:
            subscription.status = 'active'
            subscription.is_trial = False
            days = 365 if billing_cycle == 'yearly' else 30
            subscription.start_date = timezone.now()
            subscription.end_date = timezone.now() + timedelta(days=days)
        else:
            subscription.status = 'trial'
            subscription.is_trial = True

        subscription.save()
        self._sync_company_status(subscription.company, subscription.status)
        
        # Trigger Email
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=subscription.company,
                recipient=subscription.company.email,
                email_type='subscription_assigned',
                context={
                    'company_name': subscription.company.name,
                    'subject': 'Subscription Assigned',
                    'plan_name': plan.name,
                    'message': f'Your company has been assigned the {plan.name} plan on a {billing_cycle} basis.'
                }
            )
        except Exception:
            pass

        return Response({'status': 'plan assigned', 'new_status': subscription.status})

    @action(detail=True, methods=['post'])
    def upgrade(self, request, pk=None):
        """Upgrade or downgrade plan. Updates features and syncs company status."""
        subscription = self.get_object()
        plan_id = request.data.get('plan_id')
        billing_cycle = request.data.get('billing_cycle', subscription.billing_cycle)
        if not plan_id:
            return Response({'error': 'plan_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            plan = PricingPlan.objects.get(id=plan_id)
        except PricingPlan.DoesNotExist:
            return Response({'error': 'Plan not found'}, status=status.HTTP_404_NOT_FOUND)

        subscription.plan = plan
        subscription.billing_cycle = billing_cycle
        subscription.status = 'active'
        subscription.is_trial = False
        subscription.has_inventory = plan.has_inventory
        subscription.has_analytics = plan.has_analytics
        subscription.start_date = timezone.now()
        days = 365 if billing_cycle == 'yearly' else 30
        subscription.end_date = timezone.now() + timedelta(days=days)
        subscription.save()
        self._sync_company_status(subscription.company, 'active')
        
        # Trigger Email
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=subscription.company,
                recipient=subscription.company.email,
                email_type='subscription_updated',
                context={
                    'company_name': subscription.company.name,
                    'subject': 'Subscription Updated Successfully',
                    'plan_name': plan.name,
                    'message': f'Your subscription has been successfully updated to the {plan.name} plan.'
                }
            )
        except Exception:
            pass

        return Response({'status': 'subscription upgraded', 'plan': plan.name})

    @action(detail=True, methods=['post'])
    def suspend(self, request, pk=None):
        subscription = self.get_object()
        subscription.status = 'suspended'
        subscription.save(update_fields=['status', 'updated_at'])
        self._sync_company_status(subscription.company, 'suspended')
        return Response({'status': 'subscription suspended'})

    @action(detail=True, methods=['post'])
    def expire(self, request, pk=None):
        subscription = self.get_object()
        subscription.status = 'expired'
        subscription.end_date = timezone.now()
        subscription.save(update_fields=['status', 'end_date', 'updated_at'])
        self._sync_company_status(subscription.company, 'expired')
        
        # Trigger Email
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=subscription.company,
                recipient=subscription.company.email,
                email_type='subscription_expired',
                context={
                    'company_name': subscription.company.name,
                    'subject': 'Subscription Expired',
                    'message': 'Your subscription has expired. Please renew your plan to restore full access.'
                }
            )
        except Exception:
            pass

        return Response({'status': 'subscription expired'})

    @action(detail=True, methods=['post'])
    def reactivate(self, request, pk=None):
        subscription = self.get_object()
        billing_cycle = subscription.billing_cycle or 'monthly'
        days = 365 if billing_cycle == 'yearly' else 30
        subscription.status = 'active'
        subscription.start_date = timezone.now()
        subscription.end_date = timezone.now() + timedelta(days=days)
        subscription.save(update_fields=['status', 'start_date', 'end_date', 'updated_at'])
        self._sync_company_status(subscription.company, 'active')
        return Response({'status': 'subscription reactivated'})

    @action(detail=True, methods=['post'])
    def extend(self, request, pk=None):
        subscription = self.get_object()
        days = int(request.data.get('days', 30))
        if days <= 0:
            return Response({'error': 'days must be positive'}, status=status.HTTP_400_BAD_REQUEST)
        subscription.end_date = subscription.end_date + timedelta(days=days)
        # If subscription was expired and we extend, reactivate
        if subscription.status == 'expired':
            subscription.status = 'active'
            self._sync_company_status(subscription.company, 'active')
        subscription.save()
        return Response({'status': 'subscription extended', 'new_end_date': subscription.end_date, 'days_added': days})

    @action(detail=True, methods=['post'])
    def renew(self, request, pk=None):
        subscription = self.get_object()
        billing_cycle = request.data.get('billing_cycle', subscription.billing_cycle or 'monthly')
        days = 365 if billing_cycle == 'yearly' else 30
        subscription.billing_cycle = billing_cycle
        subscription.start_date = timezone.now()
        subscription.end_date = timezone.now() + timedelta(days=days)
        subscription.status = 'active'
        subscription.is_trial = False
        subscription.save()
        self._sync_company_status(subscription.company, 'active')
        return Response({'status': 'subscription renewed', 'billing_cycle': billing_cycle, 'days': days})


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['invoice_number', 'company__name', 'plan__name']
    ordering_fields = ['created_at', 'due_date', 'amount', 'status']

    def get_queryset(self):
        qs = Payment.objects.select_related('company', 'subscription', 'plan').order_by('-created_at')
        # Optional status filter via query param
        status_filter = self.request.query_params.get('status')
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)
        return qs

    def perform_create(self, serializer):
        """Auto-generate invoice_number if not provided."""
        if not serializer.validated_data.get('invoice_number'):
            company = serializer.validated_data.get('company')
            prefix = company.name[:4].upper().replace(' ', '') if company else 'INV'
            import uuid as _uuid
            inv = f"INV-{prefix}-{timezone.now().strftime('%Y%m')}-{str(_uuid.uuid4())[:6].upper()}"
            serializer.save(invoice_number=inv)
        else:
            serializer.save()

    # ── Status change actions ─────────────────────────────────────────────────

    @action(detail=True, methods=['post'])
    def mark_paid(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'paid'
        payment.paid_date = timezone.now()
        if request.data.get('notes'):
            payment.notes = request.data.get('notes')
        payment.save()
        # Sync company & subscription status
        sub = payment.subscription
        if sub:
            sub.status = 'active'
            sub.is_trial = False
            sub.save(update_fields=['status', 'is_trial'])
            SubscriptionViewSet._sync_company_status(payment.company, 'active')

        # Trigger Email Notifications
        try:
            from emails.services import EmailService
            plan_name = payment.plan.name if payment.plan else (payment.subscription.plan.name if payment.subscription and payment.subscription.plan else 'Standard')
            sub_end = payment.subscription.end_date.strftime('%Y-%m-%d') if payment.subscription and payment.subscription.end_date else 'N/A'
            payment_date_str = payment.paid_date.strftime('%Y-%m-%d') if payment.paid_date else timezone.now().strftime('%Y-%m-%d')

            # Payment Confirmed Email
            EmailService.send_email(
                company=payment.company,
                recipient=payment.company.email,
                email_type='payment_confirmed',
                context={
                    'company_name': payment.company.name,
                    'invoice_number': payment.invoice_number,
                    'amount_paid': f"{payment.amount:.2f}",
                    'payment_date': payment_date_str,
                    'payment_method': payment.payment_method or 'Bank Transfer',
                    'transaction_status': 'PAID',
                    'plan_name': plan_name,
                    'subscription_validity': sub_end,
                    'payment_notes': payment.notes or '',
                    'show_payment_summary': True,
                    'cta_url': 'http://localhost:3000/company/subscription',
                    'cta_text': 'View Subscription'
                }
            )

            # Subscription Renewed Email
            EmailService.send_email(
                company=payment.company,
                recipient=payment.company.email,
                email_type='subscription_renewed',
                context={
                    'company_name': payment.company.name,
                    'plan_name': plan_name,
                    'renewal_date': payment_date_str,
                    'expiry_date': sub_end,
                    'status': 'Active',
                    'show_subscription_summary': True,
                    'cta_url': 'http://localhost:3000/dashboard',
                    'cta_text': 'Go to Dashboard'
                }
            )
        except Exception:
            pass

        return Response({'status': 'paid', 'detail': 'Payment marked as paid.'})

    @action(detail=True, methods=['post'])
    def mark_pending(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'pending'
        payment.paid_date = None
        if request.data.get('notes'):
            payment.notes = request.data.get('notes')
        payment.save()

        try:
            from emails.services import EmailService
            plan_name = payment.plan.name if payment.plan else (payment.subscription.plan.name if payment.subscription and payment.subscription.plan else 'Standard')
            due_date_str = payment.due_date.strftime('%Y-%m-%d') if payment.due_date else 'N/A'

            EmailService.send_email(
                company=payment.company,
                recipient=payment.company.email,
                email_type='payment_pending',
                context={
                    'company_name': payment.company.name,
                    'invoice_number': payment.invoice_number,
                    'amount_due': f"{payment.amount:.2f}",
                    'due_date': due_date_str,
                    'transaction_status': 'PENDING',
                    'plan_name': plan_name,
                    'payment_notes': payment.notes or '',
                    'show_payment_summary': True,
                    'cta_url': 'http://localhost:3000/company/subscription',
                    'cta_text': 'Complete Payment'
                }
            )
        except Exception:
            pass

        return Response({'status': 'pending', 'detail': 'Payment marked as pending.'})

    @action(detail=True, methods=['post'])
    def mark_partially_paid(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'partially_paid'
        if request.data.get('notes'):
            payment.notes = request.data.get('notes')
        payment.save()

        try:
            from emails.services import EmailService
            plan_name = payment.plan.name if payment.plan else (payment.subscription.plan.name if payment.subscription and payment.subscription.plan else 'Standard')
            part_paid = request.data.get('amount_paid', float(payment.amount) / 2.0)
            try:
                part_paid_val = float(part_paid)
            except (ValueError, TypeError):
                part_paid_val = float(payment.amount) / 2.0
            rem_val = max(0.0, float(payment.amount) - part_paid_val)

            EmailService.send_email(
                company=payment.company,
                recipient=payment.company.email,
                email_type='payment_partially_paid',
                context={
                    'company_name': payment.company.name,
                    'invoice_number': payment.invoice_number,
                    'amount_paid': f"{part_paid_val:.2f}",
                    'remaining_amount': f"{rem_val:.2f}",
                    'transaction_status': 'PARTIALLY PAID',
                    'plan_name': plan_name,
                    'payment_notes': payment.notes or '',
                    'show_payment_summary': True,
                    'cta_url': 'http://localhost:3000/company/subscription',
                    'cta_text': 'Complete Balance Payment'
                }
            )
        except Exception:
            pass

        return Response({'status': 'partially_paid', 'detail': 'Payment marked as partially paid.'})

    @action(detail=True, methods=['post'])
    def mark_trial(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'trial'
        payment.paid_date = None
        payment.save()
        sub = payment.subscription
        if sub:
            sub.status = 'trial'
            sub.is_trial = True
            sub.save(update_fields=['status', 'is_trial'])
            SubscriptionViewSet._sync_company_status(payment.company, 'trial')
        return Response({'status': 'trial', 'detail': 'Payment marked as trial.'})

    @action(detail=True, methods=['post'])
    def mark_expired(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'expired'
        payment.save()
        sub = payment.subscription
        if sub:
            sub.status = 'expired'
            sub.save(update_fields=['status'])
            SubscriptionViewSet._sync_company_status(payment.company, 'expired')

        try:
            from emails.services import EmailService
            sub_end = payment.subscription.end_date.strftime('%Y-%m-%d') if payment.subscription and payment.subscription.end_date else timezone.now().strftime('%Y-%m-%d')
            plan_name = payment.plan.name if payment.plan else (payment.subscription.plan.name if payment.subscription and payment.subscription.plan else 'Standard')

            EmailService.send_email(
                company=payment.company,
                recipient=payment.company.email,
                email_type='subscription_expired',
                context={
                    'company_name': payment.company.name,
                    'invoice_number': payment.invoice_number,
                    'expiry_date': sub_end,
                    'plan_name': plan_name,
                    'status': 'Expired',
                    'show_subscription_summary': True,
                    'cta_url': 'http://localhost:3000/company/subscription',
                    'cta_text': 'Renew Subscription'
                }
            )
        except Exception:
            pass

        return Response({'status': 'expired', 'detail': 'Payment marked as expired.'})

    @action(detail=True, methods=['post'])
    def mark_overdue(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'overdue'
        payment.save()
        return Response({'status': 'overdue', 'detail': 'Payment marked as overdue.'})

    @action(detail=True, methods=['post'])
    def suspend_access(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'suspended'
        payment.save()
        sub = payment.subscription
        if sub:
            sub.status = 'suspended'
            sub.save(update_fields=['status'])
        SubscriptionViewSet._sync_company_status(payment.company, 'suspended')
        CompanyBlockLog.objects.create(
            company=payment.company, action='suspend', performed_by=request.user
        )
        return Response({'status': 'suspended', 'detail': 'Access suspended.'})

    @action(detail=True, methods=['post'])
    def restore_access(self, request, pk=None):
        payment = self.get_object()
        payment.status = 'pending'
        payment.save()
        sub = payment.subscription
        if sub:
            sub.status = 'active'
            sub.save(update_fields=['status'])
        SubscriptionViewSet._sync_company_status(payment.company, 'active')
        CompanyBlockLog.objects.create(
            company=payment.company, action='activate', performed_by=request.user
        )
        return Response({'status': 'active', 'detail': 'Access restored.'})


class CompanyDashboardView(generics.GenericAPIView):
    """
    GET /accounts/company-dashboard/
    Provides full KPI aggregations and widget lists for the Company Dashboard.
    """
    permission_classes = [IsCompanyAdminPermission]

    def get(self, request):
        company = request.user.company
        if not company:
            return Response({'error': 'No company associated'}, status=400)
            
        from support.models import Ticket
        from notifications.models import Notification
        from django.db.models import Sum, Count, Q, F
        from django.utils import timezone
        from dateutil.relativedelta import relativedelta

        data = {
            'inventory': None,
            'analytics': None,
            'support': {
                'open_tickets_count': Ticket.objects.filter(company=company, status__in=['open', 'in_progress']).count(),
                'resolved_tickets_count': Ticket.objects.filter(company=company, status='resolved').count()
            },
            'active_users': User.objects.filter(company=company, is_active=True).count(),
            'recent_sales': [],
            'low_stock_products': [],
            'active_employees': [],
            'pending_tickets': [],
            'recent_notifications': []
        }

        # Active Employees Widget
        employees = User.objects.filter(company=company, is_active=True).order_by('-date_joined')[:5]
        data['active_employees'] = [
            {'id': u.id, 'first_name': u.first_name, 'last_name': u.last_name, 'email': u.email, 'role': u.role}
            for u in employees
        ]

        # Pending Tickets Widget
        tickets = Ticket.objects.filter(company=company, status__in=['open', 'in_progress']).order_by('-created_at')[:5]
        data['pending_tickets'] = [
            {'id': t.id, 'subject': t.subject, 'ticket_number': t.ticket_number, 'priority': t.priority}
            for t in tickets
        ]

        # Recent Notifications
        notifications = Notification.objects.filter(user=request.user).order_by('-created_at')[:5]
        data['recent_notifications'] = [
            {'id': n.id, 'title': n.title, 'message': n.message, 'created_at': n.created_at, 'read': n.is_read}
            for n in notifications
        ]

        # Check enabled features
        try:
            sub = company.subscription
            has_inv = sub.has_inventory
            has_ana = sub.has_analytics
        except:
            has_inv = False
            has_ana = False

        if has_inv:
            from inventory.models import Product, Category, Supplier, StockMovement
            
            inv_stats = Product.objects.filter(company=company).aggregate(
                total_products=Count('id'),
                low_stock=Count('id', filter=Q(quantity_in_stock__lte=F('reorder_level'))),
                total_value=Sum(F('quantity_in_stock') * F('cost_price'))
            )
            
            categories_count = Category.objects.filter(company=company).count()
            suppliers_count = Supplier.objects.filter(company=company).count()
            
            now = timezone.now()
            month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            
            monthly_sales = StockMovement.objects.filter(
                company=company, movement_type='out', created_at__gte=month_start
            ).aggregate(total_rev=Sum('total_value'))['total_rev'] or 0.0
            
            total_sales = StockMovement.objects.filter(
                company=company, movement_type='out'
            ).aggregate(total_rev=Sum('total_value'))['total_rev'] or 0.0

            # Last 6 months for chart
            revenue_chart = []
            for i in range(5, -1, -1):
                ms = (now.replace(day=1) - relativedelta(months=i)).replace(hour=0, minute=0, second=0, microsecond=0)
                me = (ms + relativedelta(months=1))
                rev = StockMovement.objects.filter(
                    company=company, movement_type='out', created_at__gte=ms, created_at__lt=me
                ).aggregate(tr=Sum('total_value'))['tr'] or 0.0
                revenue_chart.append({
                    'month': ms.strftime('%b'),
                    'sales': float(rev)
                })

            data['inventory'] = {
                'total_products': inv_stats['total_products'] or 0,
                'low_stock': inv_stats['low_stock'] or 0,
                'total_stock_value': float(inv_stats['total_value'] or 0.0),
                'total_categories': categories_count,
                'total_suppliers': suppliers_count,
                'monthly_revenue': float(monthly_sales),
                'total_revenue': float(total_sales),
                'revenue_chart': revenue_chart
            }

            # Low Stock Widget
            low_stock_prods = Product.objects.filter(company=company, quantity_in_stock__lte=F('reorder_level')).order_by('quantity_in_stock')[:5]
            data['low_stock_products'] = [
                {'id': p.id, 'name': p.name, 'sku': p.sku, 'quantity_in_stock': p.quantity_in_stock}
                for p in low_stock_prods
            ]

            # Recent Sales Widget
            recent_sales = StockMovement.objects.filter(company=company, movement_type='out').select_related('product').order_by('-created_at')[:5]
            data['recent_sales'] = [
                {'id': s.id, 'product_name': s.product.name if s.product else 'Sale', 'total_value': str(s.total_value), 'created_at': s.created_at}
                for s in recent_sales
            ]

        if has_ana:
            from analytics.models import AIInsight, AnomalyDetection
            
            insights_count = AIInsight.objects.filter(company=company).count()
            anomalies_count = AnomalyDetection.objects.filter(company=company).count()
            
            data['analytics'] = {
                'insights_generated': insights_count,
                'anomalies_detected': anomalies_count,
            }

        # Subscription status
        try:
            sub = company.subscription
            days_remaining = (sub.end_date - timezone.now()).days if sub.end_date else 0
            pending_upgrades = UpgradeRequest.objects.filter(company=company, status='pending').count()
            pending_extensions = TrialExtensionRequest.objects.filter(company=company, status='pending').count()
            
            data['subscription'] = {
                'plan_name': sub.plan.name if sub.plan else 'Unknown',
                'status': sub.status,
                'is_trial': sub.is_trial,
                'days_remaining': max(0, days_remaining),
                'pending_upgrades': pending_upgrades,
                'pending_extensions': pending_extensions
            }
        except Exception as e:
            pass
        
        return Response(data)


# ─── Revenue Dashboard View ───────────────────────────────────────────────────

class RevenueDashboardView(generics.GenericAPIView):
    """
    GET /accounts/revenue-dashboard/
    Query params:
      ?period=today|week|month|year|custom
      ?date_from=YYYY-MM-DD  (for custom)
      ?date_to=YYYY-MM-DD    (for custom)
    Returns full financial KPIs + chart data.
    """
    permission_classes = [IsPlatformOwnerPermission]

    def get(self, request):
        from dateutil.relativedelta import relativedelta
        now = timezone.now()

        # ── Determine date range ──────────────────────────────────────────────
        period = request.query_params.get('period', 'month')
        date_from_str = request.query_params.get('date_from')
        date_to_str = request.query_params.get('date_to')

        if period == 'today':
            date_from = now.replace(hour=0, minute=0, second=0, microsecond=0)
            date_to = now
        elif period == 'week':
            date_from = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
            date_to = now
        elif period == 'month':
            date_from = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            date_to = now
        elif period == 'year':
            date_from = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
            date_to = now
        elif period == 'custom' and date_from_str and date_to_str:
            from django.utils.dateparse import parse_date
            d_from = parse_date(date_from_str)
            d_to = parse_date(date_to_str)
            if d_from and d_to:
                date_from = timezone.make_aware(
                    timezone.datetime(d_from.year, d_from.month, d_from.day, 0, 0, 0)
                )
                date_to = timezone.make_aware(
                    timezone.datetime(d_to.year, d_to.month, d_to.day, 23, 59, 59)
                )
            else:
                date_from = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
                date_to = now
        else:
            date_from = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            date_to = now

        # ── KPI aggregations (period-scoped) ──────────────────────────────────
        period_payments = Payment.objects.filter(created_at__gte=date_from, created_at__lte=date_to)

        def _sum(qs): return float(qs.aggregate(t=Sum('amount'))['t'] or 0)

        paid_revenue = _sum(Payment.objects.filter(status='paid', paid_date__gte=date_from, paid_date__lte=date_to))
        pending_revenue = _sum(Payment.objects.filter(status='pending'))
        partial_revenue = _sum(Payment.objects.filter(status='partially_paid'))
        overdue_revenue = _sum(Payment.objects.filter(status='overdue'))

        # All-time totals
        total_paid_all = _sum(Payment.objects.filter(status='paid'))
        total_revenue_all = _sum(Payment.objects.all())

        # Month/year aggregates (calendar-based, not period-scoped)
        start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        start_of_year = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        monthly_revenue = _sum(Payment.objects.filter(status='paid', paid_date__gte=start_of_month))
        yearly_revenue = _sum(Payment.objects.filter(status='paid', paid_date__gte=start_of_year))

        # ── Company stats ─────────────────────────────────────────────────────
        trial_companies = Company.objects.filter(status='trial').count()
        expired_companies = Company.objects.filter(status='expired').count()
        active_companies = Company.objects.filter(status='active').count()
        suspended_companies = Company.objects.filter(status='suspended').count()
        total_companies = Company.objects.count()

        # ── Payment count stats ───────────────────────────────────────────────
        total_payments = Payment.objects.count()
        paid_count = Payment.objects.filter(status='paid').count()
        pending_count = Payment.objects.filter(status='pending').count()
        overdue_count = Payment.objects.filter(status='overdue').count()
        trial_count = Payment.objects.filter(status='trial').count()
        expired_count = Payment.objects.filter(status='expired').count()
        partial_count = Payment.objects.filter(status='partially_paid').count()
        suspended_count = Payment.objects.filter(status='suspended').count()

        # ── Monthly trend (last 12 months) ────────────────────────────────────
        monthly_trend = []
        for i in range(11, -1, -1):
            month_start = (now.replace(day=1) - relativedelta(months=i)).replace(
                hour=0, minute=0, second=0, microsecond=0
            )
            month_end = (month_start + relativedelta(months=1))
            rev = _sum(Payment.objects.filter(
                status='paid',
                paid_date__gte=month_start,
                paid_date__lt=month_end
            ))
            new_companies = Company.objects.filter(
                created_at__gte=month_start, created_at__lt=month_end
            ).count()
            monthly_trend.append({
                'month': month_start.strftime('%b %Y'),
                'month_short': month_start.strftime('%b'),
                'revenue': rev,
                'new_companies': new_companies,
            })

        # ── Revenue by plan ───────────────────────────────────────────────────
        from django.db.models import DecimalField
        plan_breakdown = []
        for plan in PricingPlan.objects.all().order_by('display_order'):
            rev = _sum(Payment.objects.filter(plan=plan, status='paid'))
            count = Payment.objects.filter(plan=plan).count()
            if count > 0 or rev > 0:
                plan_breakdown.append({
                    'plan_name': plan.name,
                    'plan_type': plan.plan_type,
                    'revenue': rev,
                    'payment_count': count,
                })

        # Payments with no plan
        no_plan_rev = _sum(Payment.objects.filter(plan__isnull=True, status='paid'))
        no_plan_count = Payment.objects.filter(plan__isnull=True).count()
        if no_plan_count > 0:
            plan_breakdown.append({
                'plan_name': 'Unassigned',
                'plan_type': 'other',
                'revenue': no_plan_rev,
                'payment_count': no_plan_count,
            })

        # ── Status distribution ───────────────────────────────────────────────
        status_distribution = [
            {'status': 'paid',          'label': 'Paid',            'count': paid_count,      'amount': total_paid_all},
            {'status': 'pending',       'label': 'Pending',         'count': pending_count,   'amount': pending_revenue},
            {'status': 'overdue',       'label': 'Overdue',         'count': overdue_count,   'amount': overdue_revenue},
            {'status': 'partially_paid','label': 'Partially Paid',  'count': partial_count,   'amount': partial_revenue},
            {'status': 'trial',         'label': 'Trial',           'count': trial_count,     'amount': 0},
            {'status': 'expired',       'label': 'Expired',         'count': expired_count,   'amount': 0},
            {'status': 'suspended',     'label': 'Suspended',       'count': suspended_count, 'amount': 0},
        ]

        return Response({
            # Period KPIs
            'period': period,
            'date_from': date_from.isoformat(),
            'date_to': date_to.isoformat(),
            'paid_revenue_period': paid_revenue,
            # All-time totals
            'total_revenue': total_revenue_all,
            'total_paid': total_paid_all,
            'pending_revenue': pending_revenue,
            'partial_revenue': partial_revenue,
            'overdue_revenue': overdue_revenue,
            # Calendar-based
            'monthly_revenue': monthly_revenue,
            'yearly_revenue': yearly_revenue,
            # Company stats
            'total_companies': total_companies,
            'active_companies': active_companies,
            'trial_companies': trial_companies,
            'expired_companies': expired_companies,
            'suspended_companies': suspended_companies,
            # Payment counts
            'total_payments': total_payments,
            'paid_count': paid_count,
            'pending_count': pending_count,
            'overdue_count': overdue_count,
            # Charts
            'monthly_trend': monthly_trend,
            'plan_breakdown': plan_breakdown,
            'status_distribution': status_distribution,
        })





class IsTeamManagerPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_platform_owner or request.user.is_company_admin:
            return True
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return request.user.has_permission('manage_team')
        return request.user.has_permission('view_team')

class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsTeamManagerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['email', 'first_name', 'last_name']
    ordering_fields = ['created_at', 'role']

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            return User.objects.select_related('company').order_by('-created_at')
        elif user.is_company_admin:
            return User.objects.select_related('company').filter(company=user.company).order_by('-created_at')
        return User.objects.filter(id=user.id)

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return UserCreateSerializer
        return UserSerializer

    def perform_create(self, serializer):
        from django.db import transaction
        from rest_framework.exceptions import PermissionDenied
        from .services import EmployeeLimitService
        
        company = self.request.user.company if not self.request.user.is_platform_owner else None
        
        with transaction.atomic():
            if company:
                from .models import Subscription
                Subscription.objects.select_for_update().filter(company=company).first()
                available_seats = EmployeeLimitService.get_available_seats(company)
                if available_seats <= 0:
                    raise PermissionDenied({'error': 'employee_limit_reached', 'detail': 'Your current plan does not have an available employee seat.'})
            
            plain_password = self.request.data.get('password')
            
            if not self.request.user.is_platform_owner:
                user = serializer.save(company=self.request.user.company)
            else:
                user = serializer.save()
                
            from .models import AuditLog
            AuditLog.objects.create(
                user=self.request.user,
                company=user.company,
                action='create',
                entity_type='user',
                entity_id=str(user.id),
                description=f'Employee Created: {user.email}'
            )
            
            try:
                from emails.services import EmailService
                EmailService.send_email(
                    company=user.company,
                    recipient=user.email,
                    email_type='user_invitation',
                    context={
                        'company_name': user.company.name if user.company else 'InsightFlow',
                        'employee_name': user.get_full_name(),
                        'temporary_password': plain_password,
                        'login_url': 'http://localhost:3000/login',
                    }
                )
            except Exception:
                pass
            
            try:
                from notifications.services import NotificationService
                NotificationService.send_notification(
                    company=user.company,
                    receiver_user=None,
                    notification_type='announcement',
                    category='system',
                    priority='normal',
                    source_module='accounts',
                    title='New Employee Added',
                    message=f'{user.get_full_name()} has joined your team.'
                )
            except Exception:
                pass

    @action(detail=False, methods=['get'])
    def me(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        from django.db import transaction
        from rest_framework.exceptions import PermissionDenied
        from .services import EmployeeLimitService
        
        user = self.get_object()
        
        with transaction.atomic():
            if user.company:
                from .models import Subscription
                Subscription.objects.select_for_update().filter(company=user.company).first()
                available_seats = EmployeeLimitService.get_available_seats(user.company)
                if available_seats <= 0:
                    raise PermissionDenied({'error': 'employee_limit_reached', 'detail': 'Your current plan does not have an available employee seat.'})
                    
            user.activate(performed_by=request.user)
            
            from .models import AuditLog
            AuditLog.objects.create(
                user=request.user,
                company=user.company,
                action='activate',
                entity_type='user',
                entity_id=str(user.id),
                description=f'Employee Activated: {user.email}'
            )
            
            try:
                from notifications.services import NotificationService
                NotificationService.send_notification(
                    company=user.company,
                    receiver_user=user,
                    notification_type='system',
                    category='system',
                    priority='normal',
                    source_module='accounts',
                    title='Account Activated',
                    message=f'Your account has been activated by {request.user.get_full_name() or request.user.email}.'
                )
            except Exception:
                pass
        return Response({'status': 'User activated'})

    @action(detail=True, methods=['post'])
    def deactivate(self, request, pk=None):
        user = self.get_object()
        user.deactivate(performed_by=request.user)
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=request.user,
            company=user.company,
            action='deactivate',
            entity_type='user',
            entity_id=str(user.id),
            description=f'Employee Deactivated: {user.email}'
        )
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=user.company,
                receiver_user=None,
                notification_type='system',
                category='alert',
                priority='high',
                source_module='accounts',
                title='Employee Deactivated',
                message=f'{user.get_full_name()} has been deactivated by {request.user.get_full_name() or request.user.email}.'
            )
        except Exception:
            pass
        return Response({'status': 'User deactivated'})

    @action(detail=True, methods=['post'])
    def reset_password(self, request, pk=None):
        if not request.user.is_company_admin and not request.user.is_platform_owner and not request.user.has_permission('manage_team'):
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        user = self.get_object()
        # Generate random password
        import string
        import random
        # Guarantee constraints: 1 upper, 1 lower, 1 digit, 1 special, and 8 chars
        password_chars = [
            random.choice(string.ascii_uppercase),
            random.choice(string.ascii_lowercase),
            random.choice(string.digits),
            random.choice('!@#$%^&*()_+-=[]{}|;:,.<>?')
        ]
        password_chars += random.choices(string.ascii_letters + string.digits, k=6)
        random.shuffle(password_chars)
        temp_pwd = ''.join(password_chars)
        
        user.set_password(temp_pwd)
        user.save()
        
        AuditLog.objects.create(
            user=request.user,
            company=user.company,
            action='update',
            entity_type='user',
            entity_id=str(user.id),
            description=f'Password reset for {user.email}'
        )
        
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=user.company,
                recipient=user.email,
                email_type='password_reset',
                context={
                    'company_name': user.company.name if user.company else 'InsightFlow',
                    'employee_name': user.get_full_name(),
                    'temporary_password': temp_pwd,
                    'login_url': 'http://localhost:3000/login',
                }
            )
        except Exception:
            pass
        
        return Response({'status': 'Password reset', 'temporary_password': temp_pwd})

    @action(detail=False, methods=['post'])
    def change_password(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        if not user.check_password(serializer.validated_data['old_password']):
            return Response({'old_password': 'Wrong password'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'status': 'password changed'})


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['action', 'description', 'user__email']
    ordering_fields = ['created_at']

    def get_queryset(self):
        user = self.request.user
        qs = AuditLog.objects.select_related('user', 'company').order_by('-created_at')
        if user.is_platform_owner:
            return qs
        if user.is_company_admin:
            return qs.filter(company=user.company)
        return qs.none()


class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['action', 'module', 'user__email']
    ordering_fields = ['created_at']

    def get_queryset(self):
        user = self.request.user
        qs = ActivityLog.objects.select_related('user', 'company')
        if user.is_platform_owner:
            return qs.order_by('-created_at')
        elif user.is_company_user:
            return qs.filter(company=user.company).order_by('-created_at')
        return qs.filter(user=user).order_by('-created_at')


class CompanyBlockLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CompanyBlockLogSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company__name', 'reason']
    ordering_fields = ['created_at']

    def get_queryset(self):
        return CompanyBlockLog.objects.all()





class EmailTemplateViewSet(viewsets.ModelViewSet):
    queryset = EmailTemplate.objects.all()
    serializer_class = EmailTemplateSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter]
    search_fields = ['template_type', 'subject']


class TrialRequestViewSet(viewsets.ModelViewSet):
    queryset = TrialRequest.objects.all()
    serializer_class = TrialRequestSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company_name', 'email', 'contact_person']
    ordering_fields = ['created_at', 'status']

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsPlatformOwnerPermission()]

    def perform_create(self, serializer):
        trial = serializer.save()
        try:
            from notifications.services import NotificationService
            from emails.services import EmailService
            
            # Notify platform owners
            owners = User.objects.filter(role='platform_owner')
            for owner in owners:
                NotificationService.send_notification(
                    company=None,
                    receiver_user=owner,
                    notification_type='system',
                    category='system',
                    priority='normal',
                    source_module='accounts',
                    title='New Trial Request',
                    message=f'Company "{trial.company_name}" has requested a free trial evaluation.',
                    send_email=False
                )
            
            # Confirmation email to visitor
            EmailService.send_email(
                company=None,
                recipient=trial.email,
                email_type='trial_start',
                context={
                    'company_name': trial.company_name,
                    'contact_person': trial.contact_person,
                    'message': 'Thank you for requesting a free trial. Our team is reviewing your application and will activate your account shortly.'
                }
            )
        except Exception:
            pass

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        trial = self.get_object()
        trial.status = 'approved'
        trial.approved_by = request.user
        trial.approved_at = timezone.now()
        trial.save()

        # Dynamic onboarding - create company
        company = Company.objects.create(
            name=trial.company_name,
            email=trial.email,
            phone=trial.phone,
            status='trial'
        )

        # Dynamic onboarding - create company administrator
        import random
        import string
        temp_pwd = ''.join(random.choices(string.ascii_letters + string.digits, k=10))

        admin_user = User.objects.create_user(
            email=trial.email,
            role='company_admin',
            company=company,
            first_name=trial.contact_person,
            password=temp_pwd
        )

        # ── Email 1: Welcome (no password) ───────────────────────────────────────
        try:
            from django.conf import settings as django_settings
            from emails.services import EmailService
            login_url = f"{django_settings.FRONTEND_URL}/company/login"
            EmailService.send_email(
                company=company,
                recipient=trial.email,
                email_type='welcome',
                context={
                    'company_name': trial.company_name,
                    'owner_name': trial.contact_person,
                    'username': trial.email,
                    'plan_name': 'Trial Plan',
                    'status': 'trial',
                    'date_created': company.created_at.strftime('%Y-%m-%d'),
                    'cta_url': login_url,
                    'cta_text': 'Go to Login',
                    'message': 'Your trial account has been approved and activated.',
                }
            )
        except Exception as _e:
            import logging as _logging
            _logging.getLogger(__name__).error(
                f"Welcome email failed for trial approval {trial.email}: {_e}"
            )

        # ── Email 2: Login Credentials (separate, clearly identified) ────────────
        try:
            from django.conf import settings as django_settings
            from emails.services import EmailService
            login_url = f"{django_settings.FRONTEND_URL}/company/login"
            EmailService.send_email(
                company=company,
                recipient=trial.email,
                email_type='password_reset',
                context={
                    'owner_name': trial.contact_person,
                    'username': trial.email,
                    'temp_password': temp_pwd,
                    'show_credentials': True,
                    'show_security_notice': True,
                    'cta_url': login_url,
                    'cta_text': 'Login to InsightFlow',
                    'subject': 'Your InsightFlow Login Credentials',
                }
            )
        except Exception as _e:
            import logging as _logging
            _logging.getLogger(__name__).error(
                f"Credentials email failed for trial approval {trial.email}: {_e}"
            )


        return Response({'status': 'trial approved'})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        trial = self.get_object()
        trial.status = 'rejected'
        trial.save()
        
        # Trigger Email
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=None,
                recipient=trial.email,
                email_type='trial_rejected',
                context={
                    'company_name': trial.company_name,
                    'subject': 'Trial Request Update',
                    'message': 'Thank you for your interest in InsightFlow. Unfortunately, we cannot approve your trial request at this time.'
                }
            )
        except Exception:
            pass

        return Response({'status': 'trial rejected'})


class DemoRequestViewSet(viewsets.ModelViewSet):
    queryset = DemoRequest.objects.all()
    serializer_class = DemoRequestSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company_name', 'email', 'contact_person']
    ordering_fields = ['created_at', 'status']

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsPlatformOwnerPermission()]

    def perform_create(self, serializer):
        demo = serializer.save()
        try:
            from notifications.services import NotificationService
            # Notify platform owners
            owners = User.objects.filter(role='platform_owner')
            for owner in owners:
                NotificationService.send_notification(
                    company=None,
                    receiver_user=owner,
                    notification_type='system',
                    category='system',
                    priority='normal',
                    source_module='accounts',
                    title='New Demo Requested',
                    message=f'Company "{demo.company_name}" ({demo.contact_person}) has requested a product demo.',
                    send_email=False
                )
        except Exception:
            pass

    @action(detail=True, methods=['post'])
    def schedule(self, request, pk=None):
        demo = self.get_object()
        demo.status = 'scheduled'
        demo.scheduled_by = request.user
        demo.save()
        return Response({'status': 'demo scheduled'})

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        demo = self.get_object()
        demo.status = 'completed'
        demo.save()
        return Response({'status': 'demo completed'})

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        demo = self.get_object()
        demo.status = 'cancelled'
        demo.save()
        return Response({'status': 'demo cancelled'})


class UpgradeRequestViewSet(viewsets.ModelViewSet):
    serializer_class = UpgradeRequestSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company__name', 'reason']
    ordering_fields = ['created_at', 'status']

    def get_permissions(self):
        if self.action in ['approve', 'reject', 'destroy', 'update', 'partial_update']:
            return [IsPlatformOwnerPermission()]
        return [IsCompanyAdminPermission()]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            return UpgradeRequest.objects.all()
        return UpgradeRequest.objects.filter(company=user.company)

    def perform_create(self, serializer):
        user = self.request.user
        company = user.company
        
        # 1. Verify Active Subscription
        sub = Subscription.objects.filter(company=company).first()
        if not sub or sub.status != 'active':
            raise ValidationError("You must have an active subscription to request an upgrade.")
            
        current_plan = sub.plan
        
        # 2. Prevent Duplicate Requests
        if UpgradeRequest.objects.filter(company=company, status__in=['pending', 'under_review']).exists():
            raise ValidationError("Your company already has a pending upgrade request. Please wait for it to be reviewed.")
            
        # 3. Validate Target Plan
        requested_plan = serializer.validated_data.get('requested_plan')
        if not requested_plan:
            raise ValidationError("Requested plan is required.")
        if current_plan and requested_plan == current_plan:
            raise ValidationError("You cannot upgrade to your current plan.")
            
        # Prevent downgrades (e.g., Business Suite -> Core)
        if current_plan and current_plan.slug == PLAN_BUSINESS_SUITE and requested_plan.slug == PLAN_CORE:
            raise ValidationError("Downgrades must be requested through support. You cannot request a downgrade through the upgrade flow.")

        # 4. Enforce Business Suite Restriction
        if current_plan and current_plan.slug == PLAN_BUSINESS_SUITE and not sub.is_trial:
            raise ValidationError("Your company is already subscribed to the InsightFlow Business Suite, which is the highest plan available.")

        # 5. Save Request
        req = serializer.save(
            company=company, 
            requested_by=user,
            current_plan=current_plan
        )
        # Notify Platform Owner
        NotificationService.send_notification(
            title=f"Upgrade Request from {req.company.name}",
            message=f"{req.company.name} has requested an upgrade to {req.requested_plan.name if req.requested_plan else 'a new plan'}.",
            company=None,
            receiver_user=None,
            notification_type='upgrade_requested',
            category='system',
            priority='high',
            source_module='subscription',
            action_url='/platform/subscription-approvals'
        )

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        upgrade = self.get_object()
        internal_notes = request.data.get('internal_notes', '')
        upgrade.status = 'approved'
        upgrade.internal_notes = internal_notes
        upgrade.approved_by = request.user
        upgrade.approved_at = timezone.now()
        upgrade.save()

        # Update subscription immediately
        if upgrade.requested_plan:
            sub, _ = Subscription.objects.get_or_create(company=upgrade.company)
            old_plan = sub.plan
            sub.plan = upgrade.requested_plan
            sub.has_inventory = upgrade.requested_plan.has_inventory
            sub.has_analytics = upgrade.requested_plan.has_analytics
            sub.status = 'active'
            sub.is_trial = False
            sub.end_date = timezone.now() + timedelta(days=30)
            sub.save()

            # Record history
            SubscriptionHistory.objects.create(
                subscription=sub,
                company=upgrade.company,
                action='upgraded',
                old_plan=old_plan,
                new_plan=upgrade.requested_plan,
                new_status='active'
            )

            # Notify Company
            NotificationService.send_notification(
                title="Subscription Upgraded",
                message=f"Your subscription has been upgraded to {upgrade.requested_plan.name}. New features are now available.",
                company=upgrade.company,
                receiver_user=None,
                notification_type='subscription_updated',
                category='system',
                priority='high',
                source_module='subscription',
                action_url='/company/subscription'
            )
            
            # Email Notification
            EmailService.send_email(
                company=upgrade.company,
                recipient=upgrade.company.email,
                email_type='subscription_updated',
                context={'plan_name': upgrade.requested_plan.name}
            )

        return Response({'status': 'upgrade approved'})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        upgrade = self.get_object()
        internal_notes = request.data.get('internal_notes', '')
        upgrade.status = 'rejected'
        upgrade.internal_notes = internal_notes
        upgrade.save()

        # Notify Company
        NotificationService.send_notification(
            title="Upgrade Request Rejected",
            message="Your subscription upgrade request could not be approved at this time.",
            company=upgrade.company,
            receiver_user=None,
            notification_type='system',
            category='system',
            priority='normal',
            source_module='subscription',
            action_url='/company/subscription'
        )

        return Response({'status': 'upgrade rejected'})

class TrialExtensionRequestViewSet(viewsets.ModelViewSet):
    serializer_class = TrialExtensionRequestSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company__name', 'reason']
    ordering_fields = ['created_at', 'status']

    def get_permissions(self):
        if self.action in ['approve', 'reject', 'destroy', 'update', 'partial_update']:
            return [IsPlatformOwnerPermission()]
        return [IsCompanyAdminPermission()]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            return TrialExtensionRequest.objects.all()
        return TrialExtensionRequest.objects.filter(company=user.company)

    def perform_create(self, serializer):
        req = serializer.save(company=self.request.user.company, requested_by=self.request.user)
        # Notify Platform Owner
        NotificationService.send_notification(
            title=f"Trial Extension Request: {req.company.name}",
            message=f"{req.company.name} requested a {req.extension_days_requested}-day trial extension.",
            company=None,
            receiver_user=None,
            notification_type='trial_requested',
            category='system',
            priority='high',
            source_module='subscription',
            action_url='/platform/subscription-approvals'
        )

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        trial_req = self.get_object()
        days_approved = request.data.get('extension_days_approved', trial_req.extension_days_requested)
        internal_notes = request.data.get('internal_notes', '')
        
        trial_req.status = 'approved'
        trial_req.extension_days_approved = days_approved
        trial_req.internal_notes = internal_notes
        trial_req.approved_by = request.user
        trial_req.approved_at = timezone.now()
        trial_req.save()

        # Update subscription
        sub, _ = Subscription.objects.get_or_create(company=trial_req.company)
        sub.end_date = sub.end_date + timedelta(days=int(days_approved))
        sub.status = 'trial'
        sub.is_trial = True
        sub.save()

        # Record history
        SubscriptionHistory.objects.create(
            subscription=sub,
            company=trial_req.company,
            action='extended',
            old_plan=sub.plan,
            new_plan=sub.plan,
            new_status='trial'
        )

        # Notify Company
        NotificationService.send_notification(
            title="Trial Extended",
            message=f"Your trial has been extended by {days_approved} days. Thank you for continuing to evaluate our platform.",
            company=trial_req.company,
            receiver_user=None,
            notification_type='subscription_updated',
            category='system',
            priority='high',
            source_module='subscription',
            action_url='/company/subscription'
        )

        return Response({'status': 'trial extended'})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        trial_req = self.get_object()
        internal_notes = request.data.get('internal_notes', '')
        trial_req.status = 'rejected'
        trial_req.internal_notes = internal_notes
        trial_req.save()

        # Notify Company
        NotificationService.send_notification(
            title="Trial Extension Declined",
            message="Your trial extension request could not be approved at this time.",
            company=trial_req.company,
            receiver_user=None,
            notification_type='system',
            category='system',
            priority='normal',
            source_module='subscription',
            action_url='/company/subscription'
        )

        return Response({'status': 'trial extension rejected'})



class SystemSettingsViewSet(viewsets.ModelViewSet):
    queryset = SystemSettings.objects.all().order_by('id')
    serializer_class = SystemSettingsSerializer
    permission_classes = [IsPlatformOwnerPermission]


class SuperAdminDashboardView(generics.GenericAPIView):
    permission_classes = [IsPlatformOwnerPermission]

    def get(self, request):
        from django.utils import timezone
        from datetime import timedelta
        from django.db.models import Sum
        
        now = timezone.now()
        start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        # Local imports
        from emails.models import EmailLog
        from notifications.models import Notification
        from reports.models import Report
        from analytics.models import Dataset
        from support.models import Ticket
        from .models import ActivityLog
        from website.models import Inquiry

        monthly_revenue_chart = []
        for i in range(11, -1, -1):
            month_start = (now.replace(day=1) - timedelta(days=i * 30)).replace(
                day=1, hour=0, minute=0, second=0, microsecond=0
            )
            if month_start.month == 12:
                month_end = month_start.replace(year=month_start.year + 1, month=1)
            else:
                month_end = month_start.replace(month=month_start.month + 1)

            month_revenue = Payment.objects.filter(
                status='paid',
                paid_date__gte=month_start,
                paid_date__lt=month_end
            ).aggregate(total=Sum('amount'))['total'] or 0

            month_companies = Company.objects.filter(
                created_at__gte=month_start,
                created_at__lt=month_end
            ).count()

            monthly_revenue_chart.append({
                'month': month_start.strftime('%b'),
                'revenue': float(month_revenue),
                'companies': month_companies,
            })

        inventory_subscribers = Subscription.objects.filter(
            has_inventory=True, has_analytics=False, status__in=['active', 'trial']
        ).count()
        analytics_subscribers = 0
        suite_subscribers = Subscription.objects.filter(
            has_inventory=True, has_analytics=True, status__in=['active', 'trial']
        ).count()

        # Fetch recent activities efficiently
        activities = ActivityLog.objects.select_related('user', 'company').order_by('-created_at')[:10]
        recent_activities = []
        for act in activities:
            recent_activities.append({
                'id': act.id,
                'action': act.action,
                'description': act.details.get('description', act.action) if isinstance(act.details, dict) else act.action,
                'created_at': act.created_at,
                'user_name': act.user.get_full_name() if act.user else 'System',
                'company_name': act.company.name if act.company else 'Platform'
            })

        data = {
            'total_companies': Company.objects.count(),
            'active_companies': Company.objects.filter(status='active').count(),
            'suspended_companies': Company.objects.filter(status='suspended').count(),
            'trial_companies': Company.objects.filter(status='trial').count(),
            'blocked_companies': Company.objects.filter(status='blocked').count(),
            'active_users': User.objects.filter(is_active=True).count(),
            'monthly_revenue': Payment.objects.filter(
                status='paid', paid_date__gte=start_of_month
            ).aggregate(total=Sum('amount'))['total'] or 0,
            'active_subscriptions': Subscription.objects.filter(status='active').count(),
            'expired_subscriptions': Subscription.objects.filter(status='expired').count(),

            'reports_generated': Report.objects.count(),
            'data_uploads': Dataset.objects.count(),

            'pending_upgrade_requests': UpgradeRequest.objects.filter(status='pending').count(),
            'pending_trial_requests': TrialRequest.objects.filter(status='pending').count(),
            'pending_seat_requests': EmployeeSeatRequest.objects.filter(status='pending').count(),
            'pending_payments': Payment.objects.filter(status='pending').count(),
            'open_support_requests': Ticket.objects.filter(status__in=['open', 'in_progress']).count(),
            'emails_sent': EmailLog.objects.count(),
            'notifications': Notification.objects.count(),
            'new_companies_this_month': Company.objects.filter(created_at__gte=start_of_month).count(),

            'inventory_subscribers': inventory_subscribers,
            'analytics_subscribers': analytics_subscribers,
            'suite_subscribers': suite_subscribers,

            'monthly_revenue_chart': monthly_revenue_chart,
            'recent_activities': recent_activities,

            'inquiries_total': Inquiry.objects.count(),
            'inquiries_unread': Inquiry.objects.filter(status='new').count(),
            'inquiries_in_progress': Inquiry.objects.filter(status='in_progress').count(),
            'inquiries_closed': Inquiry.objects.filter(status='closed').count(),
        }
        return Response(data)




class DiscountCouponViewSet(viewsets.ModelViewSet):
    queryset = DiscountCoupon.objects.all()
    serializer_class = DiscountCouponSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['code', 'name', 'description']
    ordering_fields = ['created_at', 'expiry_date', 'used_count']

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        coupon = self.get_object()
        coupon.is_active = not coupon.is_active
        coupon.save()
        return Response({'status': 'active' if coupon.is_active else 'inactive', 'is_active': coupon.is_active})

    @action(detail=False, methods=['post'])
    def validate(self, request):
        code = request.data.get('code', '').upper().strip()
        plan_id = request.data.get('plan_id')
        try:
            coupon = DiscountCoupon.objects.get(code=code)
        except DiscountCoupon.DoesNotExist:
            return Response({'valid': False, 'message': 'Invalid coupon code'}, status=400)
        
        if not coupon.is_valid:
            if coupon.is_expired:
                return Response({'valid': False, 'message': 'Coupon has expired'}, status=400)
            if coupon.is_usage_exhausted:
                return Response({'valid': False, 'message': 'Coupon usage limit reached'}, status=400)
            return Response({'valid': False, 'message': 'Coupon is inactive'}, status=400)
        
        if plan_id:
            applicable = coupon.applicable_plans.all()
            if applicable.exists() and not applicable.filter(id=plan_id).exists():
                return Response({'valid': False, 'message': 'Coupon not applicable for this plan'}, status=400)
        
        return Response({
            'valid': True,
            'code': coupon.code,
            'name': coupon.name,
            'discount_type': coupon.discount_type,
            'discount_value': str(coupon.discount_value),
            'max_discount_amount': str(coupon.max_discount_amount) if coupon.max_discount_amount else None,
        })


class InvoiceViewSet(viewsets.ModelViewSet):
    serializer_class = InvoiceSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['invoice_number', 'company__name']
    ordering_fields = ['created_at', 'billing_period_end', 'total_amount']

    def get_queryset(self):
        return Invoice.objects.all()

    @action(detail=True, methods=['post'])
    def mark_paid(self, request, pk=None):
        invoice = self.get_object()
        invoice.status = 'paid'
        invoice.paid_date = timezone.now()
        invoice.save()
        return Response({'status': 'invoice marked paid'})

    @action(detail=True, methods=['post'])
    def mark_sent(self, request, pk=None):
        invoice = self.get_object()
        invoice.status = 'sent'
        invoice.save()
        return Response({'status': 'invoice marked sent'})

    @action(detail=True, methods=['post'])
    def mark_cancelled(self, request, pk=None):
        invoice = self.get_object()
        invoice.status = 'cancelled'
        invoice.save()
        return Response({'status': 'invoice cancelled'})


class SubscriptionHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SubscriptionHistorySerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company__name', 'coupon_code', 'action']
    ordering_fields = ['created_at']

    def get_queryset(self):
        return SubscriptionHistory.objects.all()


class RenewalHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = RenewalHistorySerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company__name', 'coupon_code']
    ordering_fields = ['created_at']

    def get_queryset(self):
        return RenewalHistory.objects.all()


class FeatureAccessViewSet(viewsets.ModelViewSet):
    serializer_class = FeatureAccessSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['company__name', 'feature_name']
    ordering_fields = ['feature_name']

    def get_queryset(self):
        return FeatureAccess.objects.all()

    @action(detail=True, methods=['post'])
    def toggle(self, request, pk=None):
        access = self.get_object()
        access.is_enabled = not access.is_enabled
        access.save()
        return Response({'status': 'enabled' if access.is_enabled else 'disabled', 'is_enabled': access.is_enabled})


from .models import EmployeeSeatRequest, SystemSettings
from .serializers import EmployeeSeatRequestSerializer

class EmployeeSeatRequestViewSet(viewsets.ModelViewSet):
    serializer_class = EmployeeSeatRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            return EmployeeSeatRequest.objects.all().order_by('-created_at')
        return EmployeeSeatRequest.objects.filter(company=user.company).order_by('-created_at')

    def perform_create(self, serializer):
        user = self.request.user
        
        # Check if there's already a pending request
        if EmployeeSeatRequest.objects.filter(company=user.company, status='pending').exists():
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'detail': 'A pending request already exists for your company.'})
            
        sys_settings = SystemSettings.objects.first()
        price = sys_settings.additional_employee_seat_price if sys_settings else 500.00
        
        instance = serializer.save(
            company=user.company,
            requested_by=user,
            status='pending',
            price_per_seat=price
        )
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=user,
            company=user.company,
            action='create',
            entity_type='seat_request',
            entity_id=str(instance.id),
            description=f'Seat Request Submitted for {instance.requested_quantity} seats'
        )

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if not request.user.is_platform_owner:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only Platform Owners can approve seat requests.")
            
        instance = self.get_object()
        if instance.status != 'pending':
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'detail': 'Only pending requests can be approved.'})
            
        approved_quantity = int(request.data.get('approved_quantity', instance.requested_quantity))
        
        instance.status = 'approved'
        instance.approved_quantity = approved_quantity
        instance.approved_by = request.user
        instance.save()
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=request.user,
            company=instance.company,
            action='approve',
            entity_type='seat_request',
            entity_id=str(instance.id),
            description=f'Seat Request Approved for {approved_quantity} seats'
        )
        
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=instance.company,
                receiver_user=instance.requested_by,
                notification_type='system',
                category='system',
                priority='high',
                source_module='accounts',
                title='Seat Request Approved',
                message=f'Your request for {approved_quantity} additional employee seats has been approved.'
            )
        except Exception:
            pass
            
        from rest_framework.response import Response
        return Response({'status': 'approved', 'approved_quantity': approved_quantity})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        if not request.user.is_platform_owner:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only Platform Owners can reject seat requests.")
            
        instance = self.get_object()
        if instance.status != 'pending':
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'detail': 'Only pending requests can be rejected.'})
            
        instance.status = 'rejected'
        instance.save()
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=request.user,
            company=instance.company,
            action='reject',
            entity_type='seat_request',
            entity_id=str(instance.id),
            description=f'Seat Request Rejected'
        )
        
        from rest_framework.response import Response
        return Response({'status': 'rejected'})
