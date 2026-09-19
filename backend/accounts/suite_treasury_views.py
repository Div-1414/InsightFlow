from decimal import Decimal
from django.db.models import Sum, Q, Count
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError, PermissionDenied

from .models import SuiteTreasury, CompanySettings, Company, ActivityLog
from .suite_treasury_serializers import (
    SuiteTreasurySerializer,
    SuiteTreasurySummarySerializer,
    SuiteTreasurySettingsSerializer
)
from .treasury_pdf import TreasuryPassbookBuilder, resolve_period, build_filename

VALID_PERIODS    = {'today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month', 'financial_year', 'all', 'custom'}
VALID_TX_TYPES   = {'in', 'out'}
VALID_CATEGORIES = {c[0] for c in SuiteTreasury.CATEGORY_CHOICES}


class IsBusinessSuiteSubscriberPermission(permissions.BasePermission):
    """
    Allows access only if the user's company subscription is entitled to Business Suite features
    (can_access_business_advisor == True).
    """
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        if not getattr(request.user, 'company', None):
            return False
            
        try:
            sub = request.user.company.subscription
            if not bool(sub.can_access_business_advisor):
                return False
                
            req_perms = getattr(view, 'explicit_permissions', {'view': 'view_treasury', 'manage': 'manual_treasury'})
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission(req_perms['manage'])
            return request.user.has_permission(req_perms['view'])
        except Exception:
            return False


def evaluate_low_balance_alert(company):
    """
    Evaluates current running treasury balance against CompanySettings.low_balance_threshold.
    Implements anti-spam state tracking: only notifies when crossing below threshold, and resets
    state when balance recovers above threshold.
    """
    try:
        settings, _ = CompanySettings.objects.get_or_create(company=company)
        in_sum = SuiteTreasury.objects.filter(company=company, transaction_type='in').aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
        out_sum = SuiteTreasury.objects.filter(company=company, transaction_type='out').aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
        current_balance = in_sum - out_sum
        threshold = settings.low_balance_threshold
        
        if current_balance < threshold:
            # Only trigger alert if anti-spam state is False and alerts are enabled
            if not settings.low_balance_alert_triggered and settings.low_balance_alert:
                try:
                    from notifications.services import NotificationService
                    NotificationService.send_notification(
                        title='Low Treasury Balance Alert',
                        message=f'Business Suite Treasury balance (₹{current_balance:,.2f}) has fallen below the configured threshold of ₹{threshold:,.2f}.',
                        company=company,
                        notification_type='alert',
                        category='alert',
                        action_url='/company/suite-treasury'
                    )
                except Exception:
                    pass
            settings.low_balance_alert_triggered = True
            settings.save(update_fields=['low_balance_alert_triggered'])
        else:
            # Balance has recovered above threshold; reset anti-spam state
            if settings.low_balance_alert_triggered:
                settings.low_balance_alert_triggered = False
                settings.save(update_fields=['low_balance_alert_triggered'])
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Failed to evaluate suite treasury low balance alert: {e}")


class SuiteTreasuryViewSet(viewsets.ModelViewSet):
    serializer_class = SuiteTreasurySerializer
    permission_classes = [IsBusinessSuiteSubscriberPermission]

    def _is_company_admin(self):
        user = self.request.user
        if getattr(user, 'is_platform_owner', False):
            return True
        return getattr(user, 'is_company_admin', False) or getattr(user, 'role', '') in ['admin', 'owner']

    def get_queryset(self):
        if getattr(self.request.user, 'is_platform_owner', False):
            company_id = self.request.query_params.get('company')
            if company_id:
                return SuiteTreasury.objects.filter(company_id=company_id)
            return SuiteTreasury.objects.all()
        return SuiteTreasury.objects.filter(company=self.request.user.company)

    def _get_balance_map(self, company):
        all_txs = SuiteTreasury.objects.filter(company=company).order_by('date', 'created_at', 'id').only('id', 'transaction_type', 'amount')
        bmap = {}
        running = 0.0
        for tx in all_txs:
            amt = float(tx.amount)
            before = running
            if tx.transaction_type == 'in':
                credit = amt
                debit = 0.0
                running += credit
            else:
                credit = 0.0
                debit = amt
                running -= debit
            bmap[str(tx.id)] = {
                'balance_before': round(before, 2),
                'credit': round(credit, 2),
                'debit': round(debit, 2),
                'balance_after': round(running, 2)
            }
        return bmap, running

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if self.request.user.is_authenticated and getattr(self.request.user, 'company', None):
            bmap, current_bal = self._get_balance_map(self.request.user.company)
            context['balance_map'] = bmap
            context['current_balance'] = Decimal(str(round(current_bal, 2)))
        return context

    def perform_create(self, serializer):
        company = self.request.user.company
        category = serializer.validated_data.get('category')
        
        if category == 'opening_balance':
            if not self._is_company_admin():
                raise PermissionDenied("Only Company Owner or Administrator can create or modify the Opening Balance.")
            if SuiteTreasury.objects.filter(company=company, category='opening_balance').exists():
                raise ValidationError({"category": "An Opening Balance transaction already exists for this company."})
        
        instance = serializer.save(
            company=company,
            created_by=self.request.user,
            reference_type='manual'
        )
        evaluate_low_balance_alert(company)

    def perform_update(self, serializer):
        instance = self.get_object()
        if instance.reference_type != 'manual':
            raise PermissionDenied("Automatically generated treasury transactions are read-only and cannot be modified or deleted manually.")
        if instance.category == 'opening_balance' and not self._is_company_admin():
            raise PermissionDenied("Only Company Owner or Administrator can modify the Opening Balance.")
        
        serializer.save()
        evaluate_low_balance_alert(instance.company)

    def perform_destroy(self, instance):
        if instance.reference_type != 'manual':
            raise PermissionDenied("Automatically generated treasury transactions are read-only and cannot be modified or deleted manually.")
        if instance.category == 'opening_balance' and not self._is_company_admin():
            raise PermissionDenied("Only Company Owner or Administrator can delete the Opening Balance.")
        
        company = instance.company
        instance.delete()
        evaluate_low_balance_alert(company)

    @action(detail=False, methods=['get'])
    def summary(self, request):
        company = request.user.company
        qs = self.get_queryset()
        
        in_qs = qs.filter(transaction_type='in')
        out_qs = qs.filter(transaction_type='out')
        
        total_cash_in = in_qs.aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
        total_cash_out = out_qs.aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
        
        opening_obj = qs.filter(category='opening_balance').first()
        opening_balance = opening_obj.amount if opening_obj else Decimal('0.00')
        
        total_cash_in = Decimal(str(total_cash_in)).quantize(Decimal('0.01'))
        total_cash_out = Decimal(str(total_cash_out)).quantize(Decimal('0.01'))
        opening_balance = Decimal(str(opening_balance)).quantize(Decimal('0.01'))
        
        current_balance = total_cash_in - total_cash_out
        net_movement = (total_cash_in - opening_balance) - total_cash_out if opening_obj else current_balance
        
        if opening_balance > Decimal('0.00'):
            growth = float(((current_balance - opening_balance) / opening_balance) * Decimal('100.0'))
        elif total_cash_in > Decimal('0.00'):
            growth = 100.0 if current_balance > Decimal('0.00') else 0.0
        else:
            growth = 0.0
            
        settings, _ = CompanySettings.objects.get_or_create(company=company)
        threshold = settings.low_balance_threshold
        
        # Deterministic health evaluation
        if current_balance <= Decimal('0.00') or current_balance < threshold:
            health = 'Critical'
        elif current_balance <= threshold * Decimal('1.5') or (net_movement < Decimal('0.00') and current_balance < total_cash_out * Decimal('0.5')):
            health = 'Needs Attention'
        elif current_balance >= total_cash_out * Decimal('2.0') and net_movement >= Decimal('0.00'):
            health = 'Excellent'
        elif current_balance >= total_cash_out * Decimal('1.0'):
            health = 'Healthy'
        else:
            health = 'Stable'
            
        exec_summary = {
            'status': health,
            'headline': f"Treasury is in {health.lower()} condition with net movement of ₹{net_movement:,.2f}.",
            'observations': [
                f"Current available treasury balance stands at ₹{current_balance:,.2f} against a configured alert threshold of ₹{threshold:,.2f}.",
                f"Total cumulative cash inflows are ₹{total_cash_in:,.2f} while procurement and operating outflows total ₹{total_cash_out:,.2f}.",
                f"Net treasury cash movement is {'positive' if net_movement >= 0 else 'negative'} at ₹{net_movement:,.2f}, representing a growth rate of {growth:.1f}%."
            ],
            'recommendations': []
        }
        if health == 'Critical':
            exec_summary['recommendations'].append("Immediate liquidity intervention required. Defer non-essential capital withdrawals and accelerate accounts receivable collections.")
        elif health == 'Needs Attention':
            exec_summary['recommendations'].append("Monitor cash burn closely. Ensure upcoming procurement expenses do not breach the minimum operating balance threshold.")
        elif health == 'Stable':
            exec_summary['recommendations'].append("Maintain current purchasing discipline. Consider optimizing inventory turnover to free up cash into available treasury reserves.")
        elif health == 'Healthy':
            exec_summary['recommendations'].append("Strong liquidity headroom available. Allocate excess cash reserves towards supplier prompt-payment discounts or growth investments.")
        elif health == 'Excellent':
            exec_summary['recommendations'].append("Exceptional treasury position. The business is operating with superior cash reserves, enabling strategic expansion or capital reinvestment.")

        latest_tx = qs.first()
        
        data = {
            'opening_balance': opening_balance,
            'total_cash_in': total_cash_in,
            'total_cash_out': total_cash_out,
            'current_balance': current_balance,
            'net_movement': net_movement,
            'treasury_growth': round(growth, 2),
            'treasury_health': health,
            'low_balance_threshold': threshold,
            'low_balance_alert': settings.low_balance_alert,
            'total_transactions_count': qs.count(),
            'last_transaction_date': latest_tx.date if latest_tx else None,
            'executive_summary': exec_summary
        }
        return Response(SuiteTreasurySummarySerializer(data).data)

    @action(detail=False, methods=['get'])
    def analytics(self, request):
        company = request.user.company
        qs = self.get_queryset().order_by('date', 'created_at', 'id')
        
        # 1. Growth trend (chronological running balance)
        growth_trend = []
        running = 0.0
        # Group by date or just list last 30 transactions/days for trend
        date_map = {}
        for tx in qs:
            amt = float(tx.amount)
            if tx.transaction_type == 'in':
                running += amt
            else:
                running -= amt
            dt_str = tx.date.isoformat() if hasattr(tx.date, 'isoformat') else str(tx.date)
            date_map[dt_str] = round(running, 2)
            
        for dt_str, bal in date_map.items():
            growth_trend.append({'date': dt_str, 'balance': bal})
            
        # 2. Inflow vs Outflow by category
        inflow_cats = qs.filter(transaction_type='in').values('category').annotate(total=Sum('amount'))
        outflow_cats = qs.filter(transaction_type='out').values('category').annotate(total=Sum('amount'))
        
        cat_labels = dict(SuiteTreasury.CATEGORY_CHOICES)
        inflows_data = [{'name': cat_labels.get(item['category'], item['category']), 'value': float(item['total'] or 0)} for item in inflow_cats]
        outflows_data = [{'name': cat_labels.get(item['category'], item['category']), 'value': float(item['total'] or 0)} for item in outflow_cats]
        
        return Response({
            'growth_trend': growth_trend,
            'inflows_by_category': inflows_data,
            'outflows_by_category': outflows_data,
            'total_inflow': sum(item['value'] for item in inflows_data),
            'total_outflow': sum(item['value'] for item in outflows_data)
        })

    @action(detail=False, methods=['get', 'patch'], url_path='settings')
    def alert_settings(self, request):
        company = request.user.company
        settings, _ = CompanySettings.objects.get_or_create(company=company)
        
        if request.method == 'GET':
            serializer = SuiteTreasurySettingsSerializer(settings)
            return Response(serializer.data)
            
        if request.method == 'PATCH':
            if not self._is_company_admin():
                raise PermissionDenied("Only Company Owner or Administrator can configure Treasury Alert Settings.")
            serializer = SuiteTreasurySettingsSerializer(settings, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            evaluate_low_balance_alert(company)
            return Response(serializer.data)

    # ── Suite Treasury Passbook ─────────────────────────────────────────────

    @action(detail=False, methods=['get'], url_path='passbook')
    def passbook(self, request):
        """
        Generate a professional Suite Treasury Passbook PDF.
        Reuses the same TreasuryPassbookBuilder as Inventory Treasury.

        Query params:
            period    : today|yesterday|this_week|last_week|this_month|last_month|
                        financial_year|all|custom
            date_from : YYYY-MM-DD  (required when period=custom)
            date_to   : YYYY-MM-DD  (required when period=custom)
            category  : optional filter
            type      : in|out  optional filter
        """
        # ── Security: always use request.user.company ─────────────────────────
        company = request.user.company
        if not company and not getattr(request.user, 'is_platform_owner', False):
            return Response({'error': 'You must belong to a company to generate a passbook.'}, status=400)

        # ── Parameter validation ──────────────────────────────────────────────
        period    = request.query_params.get('period', 'this_month').strip()
        date_from = request.query_params.get('date_from', '').strip()
        date_to   = request.query_params.get('date_to', '').strip()
        category  = request.query_params.get('category', '').strip()
        tx_type   = request.query_params.get('type', '').strip()

        if period not in VALID_PERIODS:
            return Response({'error': f"Invalid period '{period}'."}, status=400)
        if category and category not in VALID_CATEGORIES:
            return Response({'error': f"Invalid category '{category}'."}, status=400)
        if tx_type and tx_type not in VALID_TX_TYPES:
            return Response({'error': f"Invalid transaction type '{tx_type}'."}, status=400)

        try:
            start_date, end_date, period_label = resolve_period(period, date_from, date_to)
        except ValueError as e:
            return Response({'error': str(e)}, status=400)

        # ── Build queryset — reuse existing get_queryset() ────────────────────
        base_qs = self.get_queryset()

        # Opening balance = all transactions strictly BEFORE period start
        if start_date:
            before_qs = base_qs.filter(date__lt=start_date)
            ob_in  = before_qs.filter(transaction_type='in').aggregate(v=Sum('amount'))['v'] or Decimal('0.00')
            ob_out = before_qs.filter(transaction_type='out').aggregate(v=Sum('amount'))['v'] or Decimal('0.00')
            opening_balance = ob_in - ob_out
            period_qs = base_qs.filter(date__gte=start_date, date__lte=end_date)
        else:
            opening_balance = Decimal('0.00')
            period_qs = base_qs

        if category:
            period_qs = period_qs.filter(category=category)
        if tx_type:
            period_qs = period_qs.filter(transaction_type=tx_type)

        # Chronological order for running balance
        period_qs = period_qs.order_by('date', 'created_at', 'id')

        # ── Build transaction list with running balance ────────────────────────
        cat_labels = dict(SuiteTreasury.CATEGORY_CHOICES)
        running = opening_balance
        tx_list = []
        for tx in period_qs:
            if tx.transaction_type == 'in':
                running += tx.amount
            else:
                running -= tx.amount
            tx_list.append({
                'date':               str(tx.date),
                'category_display':   cat_labels.get(tx.category, tx.category),
                'transaction_source': tx.transaction_source,
                'remarks':            tx.remarks,
                'transaction_type':   tx.transaction_type,
                'amount':             tx.amount,
                'running_balance':    running,
                'created_by_name':    tx.created_by.get_full_name() if tx.created_by else '',
            })

        # ── Empty state ───────────────────────────────────────────────────────
        if not tx_list:
            return Response(
                {'empty': True, 'message': 'No Treasury transactions found for the selected period.'},
                status=200
            )

        # ── Generate PDF ───────────────────────────────────────────────────────
        try:
            builder = TreasuryPassbookBuilder(
                company=company,
                transactions=tx_list,
                opening_balance=opening_balance,
                period_label=period_label,
                date_from=start_date,
                date_to=end_date,
                generated_by=request.user,
                treasury_type='suite',
            )
            pdf_bytes, summary = builder.generate()
        except Exception as e:
            import logging
            logging.getLogger(__name__).error(f'Suite treasury passbook generation failed: {e}', exc_info=True)
            return Response({'error': 'PDF generation failed. Please try again.'}, status=500)

        # ── Audit log ─────────────────────────────────────────────────────────
        try:
            ActivityLog.objects.create(
                user=request.user,
                company=company,
                action='treasury_passbook_generated',
                module='suite_treasury',
                details={
                    'period': period,
                    'period_label': period_label,
                    'treasury_type': 'suite',
                    'transaction_count': len(tx_list),
                    'date_from': str(start_date) if start_date else 'all',
                    'date_to': str(end_date) if end_date else 'all',
                }
            )
        except Exception:
            pass

        # ── Return PDF ────────────────────────────────────────────────────────
        filename = build_filename(period, start_date, end_date)
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        response['X-Passbook-Filename']  = filename
        response['X-Transaction-Count']  = str(len(tx_list))
        return response
