from django.utils.deprecation import MiddlewareMixin
from django.http import JsonResponse
from rest_framework_simplejwt.authentication import JWTAuthentication
from .models import Company, User

class TenantMiddleware(MiddlewareMixin):
    def process_request(self, request):
        request.company = None
        request.is_company_user = False
        request.is_platform_owner = False
        
        if request.path.startswith('/admin/'):
            return None
        
        if not hasattr(request, 'user') or not request.user.is_authenticated:
            auth = JWTAuthentication()
            try:
                auth_result = auth.authenticate(request)
                if auth_result:
                    user = auth_result[0]
                    request.user = user
                    if user.company:
                        request.company = user.company
                        request.is_company_user = True
                    if user.is_platform_owner:
                        request.is_platform_owner = True
            except Exception:
                pass
        elif request.user.is_authenticated:
            if request.user.company:
                request.company = request.user.company
                request.is_company_user = True
            if request.user.is_platform_owner:
                request.is_platform_owner = True
        
        return None

class CompanyBlockMiddleware(MiddlewareMixin):
    """Blocks all API access for companies with status='blocked'."""
    
    EXCLUDED_PATHS = [
        '/admin/',
        '/static/',
        '/media/',
    ]
    
    def process_request(self, request):
        # Skip excluded paths
        for path in self.EXCLUDED_PATHS:
            if request.path.startswith(path):
                return None
        
        # Only check API paths
        if not request.path.startswith('/api/'):
            return None
        
        # Get user from JWT if not authenticated via session
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            auth = JWTAuthentication()
            try:
                auth_result = auth.authenticate(request)
                if auth_result:
                    user = auth_result[0]
            except Exception:
                return None
        
        if not user or not user.is_authenticated:
            return None
        
        # Platform owners are never blocked
        if user.is_platform_owner:
            return None
        
        # Check if user's company is blocked
        if user.company and user.company.is_blocked:
            return JsonResponse(
                {'detail': 'Your company account has been blocked. Please contact support.'},
                status=403
            )
        
        return None

class AuditLogMiddleware(MiddlewareMixin):
    EXCLUDED_PATHS = [
        '/api/auth/login/',
        '/api/auth/refresh/',
        '/admin/',
        '/static/',
        '/media/',
    ]
    
    def process_request(self, request):
        request._audit_log_body = getattr(request, 'body', None)
        return None
    
    def process_response(self, request, response):
        if not request.user.is_authenticated:
            return response
        
        for path in self.EXCLUDED_PATHS:
            if request.path.startswith(path):
                return response
        
        if request.method not in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return response
        
        from .models import AuditLog
        
        try:
            action_map = {
                'POST': 'create',
                'PUT': 'update',
                'PATCH': 'update',
                'DELETE': 'delete',
            }
            
            AuditLog.objects.create(
                user=request.user,
                company=getattr(request, 'company', None),
                action=action_map.get(request.method, 'admin_action'),
                entity_type=request.path,
                description=f"{request.method} {request.path}",
                ip_address=self.get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:512]
            )
        except Exception:
            pass
        
        return response
    
    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
