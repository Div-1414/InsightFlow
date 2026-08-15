from decimal import Decimal
from django.db.models import Sum, Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from .models import TreasuryTransaction, Company, ActivityLog
from .serializers import TreasuryTransactionSerializer, TreasurySummarySerializer
from .treasury_pdf import TreasuryPassbookBuilder, resolve_period, build_filename

VALID_PERIODS = {'today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month', 'financial_year', 'all', 'custom'}
VALID_TX_TYPES = {'in', 'out'}
VALID_CATEGORIES = {c[0] for c in TreasuryTransaction.CATEGORY_CHOICES}


class IsTreasurySubscriberPermission(permissions.BasePermission):
    """
    Allows access only if the user's company subscription is entitled to Basic Business Treasury
    (Inventory Plan features enabled without Business Suite features).
    """
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.user.is_platform_owner:
            return True
        if not request.user.company:
            return False
        if hasattr(request.user.company, 'subscription'):
            sub = request.user.company.subscription
            return sub.can_access_inventory and not sub.can_access_business_advisor
        return False


class TreasuryViewSet(viewsets.ModelViewSet):
    serializer_class = TreasuryTransactionSerializer
    permission_classes = [IsTreasurySubscriberPermission]

    def get_queryset(self):
        if self.request.user.is_platform_owner:
            company_id = self.request.query_params.get('company')
            if company_id:
                return TreasuryTransaction.objects.filter(company_id=company_id)
            return TreasuryTransaction.objects.all()
        return TreasuryTransaction.objects.filter(company=self.request.user.company)

    def list(self, request, *args, **kwargs):
        """
        Returns all treasury transactions ordered chronologically to compute running_balance,
        then reversed for display (newest first).
        """
        queryset = self.get_queryset().order_by('date', 'created_at')
        
        running_balance = Decimal('0.00')
        results = []
        for tx in queryset:
            if tx.transaction_type == 'in':
                running_balance += tx.amount
            else:
                running_balance -= tx.amount
            data = self.get_serializer(tx).data
            data['running_balance'] = float(running_balance)
            results.append(data)
            
        # Reverse to show newest transactions first in UI tables
        results.reverse()
        return Response(results)

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """
        Returns summary KPI metrics and operational statistics for the Treasury Dashboard.
        Equation: Opening Balance + Cash In - Cash Out = Current Treasury Balance.
        """
        queryset = self.get_queryset()
        
        opening_balance = queryset.filter(category='opening_balance').aggregate(val=Sum('amount'))['val'] or Decimal('0.00')
        
        # Cash in excludes opening balance to match exact equation: Opening Balance + Cash In - Cash Out
        total_cash_in = queryset.filter(transaction_type='in').exclude(category='opening_balance').aggregate(val=Sum('amount'))['val'] or Decimal('0.00')
        total_cash_out = queryset.filter(transaction_type='out').aggregate(val=Sum('amount'))['val'] or Decimal('0.00')
        
        opening_balance = Decimal(str(opening_balance)).quantize(Decimal('0.01'))
        total_cash_in = Decimal(str(total_cash_in)).quantize(Decimal('0.01'))
        total_cash_out = Decimal(str(total_cash_out)).quantize(Decimal('0.01'))

        
        current_balance = opening_balance + total_cash_in - total_cash_out
        net_movement = total_cash_in - total_cash_out
        
        total_credits_count = queryset.filter(transaction_type='in').count()
        total_debits_count = queryset.filter(transaction_type='out').count()
        total_transactions_count = queryset.count()
        
        last_tx = queryset.order_by('-date', '-created_at').first()
        last_transaction_date = last_tx.date if last_tx else None
        
        data = {
            'opening_balance': opening_balance,
            'total_cash_in': total_cash_in,
            'total_cash_out': total_cash_out,
            'current_balance': current_balance,
            'net_movement': net_movement,
            'total_credits_count': total_credits_count,
            'total_debits_count': total_debits_count,
            'total_transactions_count': total_transactions_count,
            'last_transaction_date': last_transaction_date,
        }
        
        serializer = TreasurySummarySerializer(data=data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        company = self.request.user.company
        if not company and self.request.user.is_platform_owner:
            company_id = self.request.data.get('company')
            if company_id:
                company = Company.objects.get(id=company_id)
            else:
                raise ValidationError("Company must be specified for platform owner actions.")
                
        if not company:
            raise ValidationError("You must belong to a company to record Treasury transactions.")
            
        category = serializer.validated_data.get('category')
        amount = serializer.validated_data.get('amount', Decimal('0.00'))
        transaction_type = serializer.validated_data.get('transaction_type')
        remarks = serializer.validated_data.get('remarks', '').strip()
        
        # Validation Rule: Require remarks
        if not remarks:
            raise ValidationError("Remarks are required for manual transactions.")
            
        # Validation Rule: Prevent zero or negative amounts
        if amount <= 0:
            raise ValidationError("Transaction amount must be greater than zero.")
            
        # Rule 2: Opening Balance Rules
        if category == 'opening_balance':
            if not (self.request.user.is_platform_owner or self.request.user.is_company_admin):
                raise ValidationError("Only the Company Owner or Admin can configure the Opening Balance.")
            if TreasuryTransaction.objects.filter(company=company, category='opening_balance').exists():
                raise ValidationError("Opening Balance has already been configured.")
            if not transaction_type:
                serializer.validated_data['transaction_type'] = 'in'
                
        # Rule 8: Prevent withdrawals exceeding current Treasury Balance
        if transaction_type == 'out' or category == 'manual_withdrawal':
            all_txs = TreasuryTransaction.objects.filter(company=company)
            in_sum = all_txs.filter(transaction_type='in').aggregate(val=Sum('amount'))['val'] or Decimal('0.00')
            out_sum = all_txs.filter(transaction_type='out').aggregate(val=Sum('amount'))['val'] or Decimal('0.00')
            curr_bal = in_sum - out_sum
            if amount > curr_bal:
                raise ValidationError(f"Withdrawal amount (₹{amount}) exceeds current Treasury Balance (₹{curr_bal}). Overdraft is not permitted.")
            if not transaction_type:
                serializer.validated_data['transaction_type'] = 'out'
        elif category == 'manual_deposit':
            if not transaction_type:
                serializer.validated_data['transaction_type'] = 'in'
                
        source = serializer.validated_data.get('transaction_source', '').strip()
        if not source:
            source = dict(TreasuryTransaction.CATEGORY_CHOICES).get(category, 'Manual Entry')
            
        serializer.save(
            company=company,
            created_by=self.request.user,
            transaction_source=source,
            reference_type='manual'
        )

    def perform_update(self, serializer):
        instance = self.get_object()
        if instance.reference_type in ['sale', 'purchase'] or instance.category in ['sale_income', 'purchase_expense']:
            raise ValidationError("Automatically generated Treasury transactions cannot be edited or deleted.")
            
        category = serializer.validated_data.get('category', instance.category)
        if category == 'opening_balance' and instance.category != 'opening_balance':
            if TreasuryTransaction.objects.filter(company=instance.company, category='opening_balance').exclude(id=instance.id).exists():
                raise ValidationError("Opening Balance has already been configured.")
                
        amount = serializer.validated_data.get('amount', instance.amount)
        if amount <= 0:
            raise ValidationError("Transaction amount must be greater than zero.")
            
        remarks = serializer.validated_data.get('remarks', instance.remarks).strip()
        if not remarks:
            raise ValidationError("Remarks are required for manual transactions.")
            
        serializer.save()

    def perform_destroy(self, instance):
        if instance.reference_type in ['sale', 'purchase'] or instance.category in ['sale_income', 'purchase_expense']:
            raise ValidationError("Automatically generated Treasury transactions cannot be edited or deleted.")
        instance.delete()

    # ── Treasury Passbook ─────────────────────────────────────────────────────

    @action(detail=False, methods=['get'], url_path='passbook')
    def passbook(self, request):
        """
        Generate a professional Treasury Passbook PDF.

        Query params:
            period      : today|yesterday|this_week|last_week|this_month|last_month|
                          financial_year|all|custom
            date_from   : YYYY-MM-DD  (required when period=custom)
            date_to     : YYYY-MM-DD  (required when period=custom)
            category    : optional filter
            type        : in|out  optional filter

        Returns: application/pdf  (FileResponse)
        """
        # ── Security: always use request.user.company ─────────────────────────
        company = request.user.company
        if not company and not request.user.is_platform_owner:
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

        # Compute opening balance = sum of ALL transactions BEFORE period start
        if start_date:
            before_qs = base_qs.filter(date__lt=start_date)
            ob_in  = before_qs.filter(transaction_type='in').aggregate(v=Sum('amount'))['v'] or Decimal('0.00')
            ob_out = before_qs.filter(transaction_type='out').aggregate(v=Sum('amount'))['v'] or Decimal('0.00')
            opening_balance = ob_in - ob_out
            period_qs = base_qs.filter(date__gte=start_date, date__lte=end_date)
        else:
            opening_balance = Decimal('0.00')
            period_qs = base_qs

        # Apply optional filters
        if category:
            period_qs = period_qs.filter(category=category)
        if tx_type:
            period_qs = period_qs.filter(transaction_type=tx_type)

        # Order chronologically for correct running balance
        period_qs = period_qs.order_by('date', 'created_at')

        # ── Build transaction list with running balance ────────────────────────
        running = opening_balance
        tx_list = []
        for tx in period_qs:
            if tx.transaction_type == 'in':
                running += tx.amount
            else:
                running -= tx.amount
            tx_list.append({
                'date':               str(tx.date),
                'category_display':   dict(TreasuryTransaction.CATEGORY_CHOICES).get(tx.category, tx.category),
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

        # ── Generate PDF using centralized builder ────────────────────────────
        try:
            builder = TreasuryPassbookBuilder(
                company=company,
                transactions=tx_list,
                opening_balance=opening_balance,
                period_label=period_label,
                date_from=start_date,
                date_to=end_date,
                generated_by=request.user,
                treasury_type='inventory',
            )
            pdf_bytes, summary = builder.generate()
        except Exception as e:
            import logging
            logging.getLogger(__name__).error(f'Treasury passbook generation failed: {e}', exc_info=True)
            return Response({'error': 'PDF generation failed. Please try again.'}, status=500)

        # ── Audit log ─────────────────────────────────────────────────────────
        try:
            ActivityLog.objects.create(
                user=request.user,
                company=company,
                action='treasury_passbook_generated',
                module='treasury',
                details={
                    'period': period,
                    'period_label': period_label,
                    'treasury_type': 'inventory',
                    'transaction_count': len(tx_list),
                    'date_from': str(start_date) if start_date else 'all',
                    'date_to': str(end_date) if end_date else 'all',
                }
            )
        except Exception:
            pass  # Audit logging must never block PDF delivery

        # ── Return PDF ────────────────────────────────────────────────────────
        filename = build_filename(period, start_date, end_date)
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        response['X-Passbook-Filename']  = filename
        response['X-Transaction-Count']  = str(len(tx_list))
        return response
