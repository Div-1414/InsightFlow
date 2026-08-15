"""
Reports ViewSet
================
Two logical report domains share this single ViewSet:
  - Company Reports  → inventory, sales, analytics, health
  - Platform Reports → platform_companies, platform_subscriptions,
                       platform_payments, platform_revenue, platform_summary

Both domains use the shared ReportEngine for PDF/Excel/CSV generation.
Business data queries are kept in private helpers (_get_<type>_data).
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.http import FileResponse
from django.db.models import Sum, Count, Q
from django.db.models.functions import TruncMonth, TruncYear

import io
from datetime import date

from .models import Report
from .serializers import ReportSerializer
from .engine import ReportEngine
from . import data_builders
from . import suite_treasury_builders
from .registry import can_generate_report

from accounts.models import (
    Company, Subscription, Payment, PricingPlan, SystemSettings
)
from inventory.models import Product, StockMovement
from analytics.models import Forecast, BusinessHealthScore


# ── Permissions ─────────────────────────────────────────────────────────────

class IsReportSubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_platform_owner:
            return True
            
        try:
            # Check basic access: user must have at least one active feature to access reports at all
            if not request.user.can_access_inventory and not request.user.can_access_analytics:
                return False
                
            # If posting (creating a report), validate the specific report type via registry
            if request.method == 'POST' and 'report_type' in request.data:
                rt = request.data['report_type']
                return can_generate_report(request.user, rt)
                
            # If getting (exporting or listing), we validate in the view method itself
            # because we need the report_type which is stored in the Report object.
            return True
        except Exception:
            return False


# ── Helpers ──────────────────────────────────────────────────────────────────

def _get_engine(request=None, company=None) -> ReportEngine:
    """Return a ReportEngine initialised with platform branding or company branding."""
    try:
        sys = SystemSettings.objects.first()
        name = sys.platform_name if sys else 'InsightFlow'
    except Exception:
        name = 'InsightFlow'
    return ReportEngine(brand_color='#B87333', platform_name=name, company=company)


def _parse_date_range(request, report=None):
    """
    Resolve (start_date, end_date) from either:
      - explicit query params date_from / date_to
      - report.period and report.period_start / report.period_end
    """
    engine = _get_engine(company=report.company if report else None)
    if request:
        date_from = request.query_params.get('date_from')
        date_to   = request.query_params.get('date_to')
        period    = request.query_params.get('period', 'month')
        if date_from and date_to:
            try:
                return (
                    date.fromisoformat(date_from),
                    date.fromisoformat(date_to),
                )
            except ValueError:
                pass
        return engine.get_date_range(period)

    if report:
        return engine.get_date_range(
            report.period,
            report.period_start,
            report.period_end,
        )
    return engine.get_date_range('month')


# ── Platform Data Builders ───────────────────────────────────────────────────

def _platform_companies_data(start, end):
    """Return (summary_section, history_section) for Company Report."""
    qs = Company.objects.all()
    in_range = qs.filter(created_at__date__gte=start, created_at__date__lte=end)

    # Status summary
    status_rows = [['Status', 'Count']]
    for s, label in Company.STATUS_CHOICES:
        status_rows.append([label, str(qs.filter(status=s).count())])
    status_rows.append(['TOTAL', str(qs.count())])

    # Registration history within range
    history = in_range.values('name', 'email', 'status', 'business_type', 'created_at').order_by('-created_at')[:200]
    history_rows = [['Company Name', 'Email', 'Status', 'Business Type', 'Registered On']]
    engine = _get_engine()
    for c in history:
        history_rows.append([
            c['name'],
            c['email'],
            c['status'].title(),
            c['business_type'].replace('_', ' ').title() if c['business_type'] else 'N/A',
            engine.fmt_datetime(c['created_at']),
        ])

    return (
        {'title': 'Company Status Distribution', 'data': status_rows,
         'col_widths': [4.0, 3.0],
         'note': f'All-time company count across all statuses.'},
        {'title': f'Company Registrations ({engine.fmt_date(start)} – {engine.fmt_date(end)})',
         'data': history_rows,
         'col_widths': [2.0, 2.5, 1.2, 1.6, 1.7],
         'note': f'Showing registrations in selected date range (max 200 records).'},
    )


def _platform_subscriptions_data(start, end):
    """Return sections for Subscription Report."""
    engine = _get_engine()
    qs = Subscription.objects.select_related('company', 'plan')

    # Status distribution
    dist_rows = [['Status', 'Count']]
    for s, label in Subscription.STATUS_CHOICES:
        dist_rows.append([label, str(qs.filter(status=s).count())])
    dist_rows.append(['TOTAL', str(qs.count())])

    # Plan popularity
    plans = PricingPlan.objects.annotate(sub_count=Count('subscriptions')).order_by('-sub_count')
    plan_rows = [['Plan Name', 'Type', 'Monthly Price', 'Subscribers']]
    for p in plans:
        plan_rows.append([
            p.name,
            p.get_plan_type_display(),
            engine.fmt_currency(p.price_monthly),
            str(p.sub_count),
        ])

    # Subscription list in range
    in_range = qs.filter(created_at__date__gte=start, created_at__date__lte=end)
    sub_rows = [['Company', 'Plan', 'Status', 'Billing', 'Start Date', 'End Date']]
    for sub in in_range.order_by('-created_at')[:200]:
        sub_rows.append([
            sub.company.name if sub.company else 'N/A',
            sub.plan.name if sub.plan else 'No Plan',
            sub.status.title(),
            sub.billing_cycle.title(),
            engine.fmt_date(sub.start_date),
            engine.fmt_date(sub.end_date),
        ])

    return (
        {'title': 'Subscription Status Distribution', 'data': dist_rows,
         'col_widths': [4.0, 3.0]},
        {'title': 'Plan Popularity', 'data': plan_rows,
         'col_widths': [2.2, 2.0, 1.5, 1.3]},
        {'title': f'Subscriptions Created ({engine.fmt_date(start)} – {engine.fmt_date(end)})',
         'data': sub_rows,
         'col_widths': [1.8, 1.5, 1.0, 0.9, 1.2, 1.2],
         'note': 'Max 200 records.'},
    )


def _platform_payments_data(start, end):
    """Return sections for Payment Report."""
    engine = _get_engine()
    qs = Payment.objects.select_related('company', 'plan')

    # Status distribution
    dist_rows = [['Status', 'Count', 'Total Amount']]
    for s, label in Payment.STATUS_CHOICES:
        agg = qs.filter(status=s).aggregate(cnt=Count('id'), total=Sum('amount'))
        dist_rows.append([label, str(agg['cnt']), engine.fmt_currency(agg['total'])])

    total_agg = qs.aggregate(cnt=Count('id'), total=Sum('amount'))
    dist_rows.append(['TOTAL', str(total_agg['cnt']), engine.fmt_currency(total_agg['total'])])

    # Payment history in range
    in_range = qs.filter(created_at__date__gte=start, created_at__date__lte=end).order_by('-created_at')[:200]
    hist_rows = [['Invoice #', 'Company', 'Plan', 'Amount', 'Method', 'Status', 'Due Date', 'Paid Date']]
    for p in in_range:
        hist_rows.append([
            p.invoice_number,
            p.company.name if p.company else 'N/A',
            p.plan.name if p.plan else 'N/A',
            engine.fmt_currency(p.amount),
            p.get_payment_method_display(),
            p.status.replace('_', ' ').title(),
            engine.fmt_date(p.due_date),
            engine.fmt_date(p.paid_date) if p.paid_date else '—',
        ])

    return (
        {'title': 'Payment Status Distribution', 'data': dist_rows,
         'col_widths': [2.0, 1.2, 1.8]},
        {'title': f'Payment History ({engine.fmt_date(start)} – {engine.fmt_date(end)})',
         'data': hist_rows,
         'col_widths': [1.4, 1.3, 1.0, 0.9, 1.0, 0.9, 0.9, 0.9],
         'note': 'Max 200 records.'},
    )


def _platform_revenue_data(start, end):
    """Return sections for Revenue Report."""
    engine = _get_engine()
    paid_qs = Payment.objects.filter(status='paid')

    # Overall summary
    total = paid_qs.aggregate(total=Sum('amount'))['total'] or 0
    month_total = paid_qs.filter(
        paid_date__date__gte=start, paid_date__date__lte=end
    ).aggregate(total=Sum('amount'))['total'] or 0

    summary_rows = [
        ['Metric', 'Value'],
        ['Total Revenue (All Time)', engine.fmt_currency(total)],
        ['Revenue in Selected Period', engine.fmt_currency(month_total)],
        ['Paid Payments', str(paid_qs.count())],
    ]

    # Monthly revenue
    monthly = (
        paid_qs
        .filter(paid_date__isnull=False)
        .annotate(month=TruncMonth('paid_date'))
        .values('month')
        .annotate(revenue=Sum('amount'), count=Count('id'))
        .order_by('month')[:36]
    )
    monthly_rows = [['Month', 'Revenue', 'Payments']]
    for m in monthly:
        monthly_rows.append([
            m['month'].strftime('%b %Y') if m['month'] else 'N/A',
            engine.fmt_currency(m['revenue']),
            str(m['count']),
        ])

    # Revenue by plan
    by_plan = (
        paid_qs
        .filter(plan__isnull=False)
        .values('plan__name')
        .annotate(revenue=Sum('amount'), count=Count('id'))
        .order_by('-revenue')
    )
    plan_rows = [['Plan', 'Revenue', 'Payments']]
    for p in by_plan:
        plan_rows.append([
            p['plan__name'] or 'N/A',
            engine.fmt_currency(p['revenue']),
            str(p['count']),
        ])

    return (
        {'title': 'Revenue Summary', 'data': summary_rows,
         'col_widths': [3.5, 3.5]},
        {'title': 'Monthly Revenue Trend', 'data': monthly_rows,
         'col_widths': [2.3, 2.5, 2.2],
         'note': 'Last 36 months of paid payment data.'},
        {'title': 'Revenue by Plan', 'data': plan_rows,
         'col_widths': [3.0, 2.5, 1.5]},
    )


def _platform_summary_data(start, end):
    """Return all sections for the Executive Summary Report."""
    engine = _get_engine()

    # Platform overview
    total_companies = Company.objects.count()
    active_companies = Company.objects.filter(status='active').count()
    trial_companies  = Company.objects.filter(status='trial').count()
    susp_companies   = Company.objects.filter(status='suspended').count()
    blkd_companies   = Company.objects.filter(status='blocked').count()

    total_subs   = Subscription.objects.count()
    active_subs  = Subscription.objects.filter(status='active').count()
    trial_subs   = Subscription.objects.filter(status='trial').count()

    paid_payments = Payment.objects.filter(status='paid')
    total_revenue = paid_payments.aggregate(total=Sum('amount'))['total'] or 0
    period_revenue = paid_payments.filter(
        paid_date__date__gte=start, paid_date__date__lte=end
    ).aggregate(total=Sum('amount'))['total'] or 0

    overview_rows = [
        ['Metric', 'Value'],
        ['Total Companies', str(total_companies)],
        ['Active Companies', str(active_companies)],
        ['Trial Companies', str(trial_companies)],
        ['Suspended Companies', str(susp_companies)],
        ['Blocked Companies', str(blkd_companies)],
        ['', ''],
        ['Total Subscriptions', str(total_subs)],
        ['Active Subscriptions', str(active_subs)],
        ['Trial Subscriptions', str(trial_subs)],
        ['', ''],
        ['Total Revenue (All Time)', engine.fmt_currency(total_revenue)],
        [f'Revenue ({engine.fmt_date(start)} – {engine.fmt_date(end)})', engine.fmt_currency(period_revenue)],
    ]

    # Combine company, subscription, payment, revenue sections
    comp_sections   = _platform_companies_data(start, end)
    sub_sections    = _platform_subscriptions_data(start, end)
    pay_sections    = _platform_payments_data(start, end)
    rev_sections    = _platform_revenue_data(start, end)

    return (
        {'title': 'Platform Executive Overview', 'data': overview_rows,
         'col_widths': [4.0, 3.0]},
        *comp_sections,
        *sub_sections,
        *pay_sections,
        *rev_sections,
    )


# ── ViewSet ──────────────────────────────────────────────────────────────────

class ReportViewSet(viewsets.ModelViewSet):
    serializer_class = ReportSerializer
    permission_classes = [IsReportSubscriberPermission]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            qs = Report.objects.all()
            # Allow filtering by scope
            scope = self.request.query_params.get('scope')
            if scope == 'platform':
                qs = qs.filter(company__isnull=True)
            elif scope == 'company':
                qs = qs.filter(company__isnull=False)
            return qs
        return Report.objects.filter(company=user.company)

    def perform_create(self, serializer):
        user = self.request.user
        if user.is_platform_owner:
            report = serializer.save(company=None, created_by=user)
        else:
            report = serializer.save(company=user.company, created_by=user)
        self._generate_report_file(report)

    # ── File generation dispatcher ──────────────────────────────────────────

    def _generate_report_file(self, report):
        try:
            engine = _get_engine(self.request, company=report.company if not report.is_platform_report else None)
            start, end = _parse_date_range(None, report)

            if report.is_platform_report:
                sections = self._get_platform_sections(report, start, end)
            else:
                sections = self._get_company_sections(report, start, end, engine)

            buffer = io.BytesIO()

            if report.format == 'pdf':
                engine.build_pdf(report, sections, buffer)
            elif report.format == 'excel':
                engine.build_excel(report, self._sections_to_sheets(sections), buffer)
            elif report.format == 'csv':
                # CSV: concatenate all sections row-by-row
                all_rows = []
                for sec in sections:
                    if sec.get('title'):
                        all_rows.append([f'=== {sec["title"]} ==='])
                    all_rows.extend(sec.get('data', []))
                    all_rows.append([])
                engine.build_csv(report, all_rows, buffer)

            buffer.seek(0)
            filename = engine.get_filename(report.id, report.format)
            report.file.save(filename, buffer, save=False)
            report.status = 'ready'
        except Exception as exc:
            import traceback
            print(f'[ReportEngine] Error generating report {report.id}: {exc}')
            traceback.print_exc()
            report.status = 'error'
        finally:
            report.save()

    @staticmethod
    def _sections_to_sheets(sections):
        """Convert PDF sections list to Excel sheets list."""
        sheets = []
        for sec in sections:
            if sec.get('data'):
                sheets.append({
                    'title': (sec.get('title') or 'Data')[:31],
                    'data': sec['data'],
                })
        return sheets or [{'title': 'Report', 'data': [['No data available']]}]

    # ── Platform section builders ────────────────────────────────────────────

    def _get_platform_sections(self, report, start, end):
        t = report.report_type
        if t == 'platform_companies':
            return list(_platform_companies_data(start, end))
        if t == 'platform_subscriptions':
            return list(_platform_subscriptions_data(start, end))
        if t == 'platform_payments':
            return list(_platform_payments_data(start, end))
        if t == 'platform_revenue':
            return list(_platform_revenue_data(start, end))
        if t == 'platform_summary':
            return list(_platform_summary_data(start, end))
        return [{'title': 'Unknown Report Type', 'data': []}]

    # ── Company section builders (refactored to use engine structures) ───────

    def _get_company_sections(self, report, start, end, engine):
        t = report.report_type
        c = report.company
        f = report.filters or {}

        # ── INVENTORY ──
        if t == 'inventory_current':      return data_builders.build_inventory_current(engine, c, start, end, f)
        if t == 'inventory_valuation':    return data_builders.build_inventory_valuation(engine, c, start, end, f)
        if t == 'inventory_low_stock':    return data_builders.build_inventory_low_stock(engine, c, start, end, f)
        if t == 'inventory_out_of_stock': return data_builders.build_inventory_out_of_stock(engine, c, start, end, f)
        if t == 'inventory_movement':     return data_builders.build_inventory_movement(engine, c, start, end, f)
        
        # ── SALES ──
        if t == 'sales_daily':            return data_builders.build_sales_daily(engine, c, start, end, f)
        if t == 'sales_weekly':           return data_builders.build_sales_weekly(engine, c, start, end, f)
        if t == 'sales_monthly':          return data_builders.build_sales_monthly(engine, c, start, end, f)
        if t == 'sales_custom':           return data_builders.build_sales_custom(engine, c, start, end, f)
        
        # ── PURCHASES ──
        if t == 'purchase_history':       return data_builders.build_purchase_history(engine, c, start, end, f)
        if t == 'purchase_supplier':      return data_builders.build_purchase_supplier(engine, c, start, end, f)
        
        # ── CUSTOMERS ──
        if t == 'customer_history':       return data_builders.build_customer_history(engine, c, start, end, f)
        if t == 'customer_top':           return data_builders.build_customer_top(engine, c, start, end, f)
        
        # ── FINANCIALS ──
        if t == 'financial_revenue':      return data_builders.build_financial_revenue(engine, c, start, end, f)
        if t == 'financial_tax':          return data_builders.build_financial_tax(engine, c, start, end, f)
        if t == 'suite_treasury_executive_summary': return suite_treasury_builders.build_suite_treasury_executive_summary(engine, c, start, end, f)
        if t == 'suite_treasury_cash_flow_statement': return suite_treasury_builders.build_suite_treasury_cash_flow_statement(engine, c, start, end, f)
        if t == 'suite_treasury_inflow_analysis': return suite_treasury_builders.build_suite_treasury_inflow_analysis(engine, c, start, end, f)
        if t == 'suite_treasury_outflow_analysis': return suite_treasury_builders.build_suite_treasury_outflow_analysis(engine, c, start, end, f)

        # ── LEGACY ──
        if t == 'inventory':              return data_builders.build_inventory_current(engine, c, start, end, f)
        if t == 'sales':                  return data_builders.build_sales_custom(engine, c, start, end, f)

        if t == 'analytics':
            forecasts = Forecast.objects.filter(company=c).order_by('-created_at')[:200]
            rows = [['Type', 'Model', 'Start', 'End', 'Avg Prediction', 'RMSE']]
            for f in forecasts:
                avg_pred = sum(f.predictions) / len(f.predictions) if f.predictions else 0
                rmse_val = (f.accuracy_metrics or {}).get('rmse', 0)
                rows.append([
                    f.get_forecast_type_display(), f.get_model_type_display(),
                    str(f.period_start), str(f.period_end),
                    f'{avg_pred:.2f}', f'{rmse_val:.2f}'
                ])
            return [{'title': 'Analytics / Forecasting Report', 'data': rows, 'col_widths': [1.4, 1.4, 1.2, 1.2, 1.4, 1.4]}]

        if t == 'health':
            scores = BusinessHealthScore.objects.filter(company=c).order_by('-calculated_at')[:200]
            rows = [['Overall Score', 'Profit Score', 'Inventory Score', 'Turnover Score', 'Date']]
            for s in scores:
                rows.append([str(s.score), str(s.profit_margin_score), str(s.inventory_efficiency_score), str(s.stock_turnover_score), engine.fmt_date(s.calculated_at)])
            return [{'title': 'Business Health Report', 'data': rows, 'col_widths': [1.4, 1.4, 1.6, 1.6, 1.5]}]

        return [{'title': 'Report', 'data': [['No data found.']]}]

    # ── Download action ──────────────────────────────────────────────────────

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        report = self.get_object()
        if not can_generate_report(request.user, report.report_type):
            return Response({'error': 'You do not have permission to access this report type on your current plan.'}, status=status.HTTP_403_FORBIDDEN)
            
        if not report.file:
            return Response({'error': 'File not ready'}, status=status.HTTP_400_BAD_REQUEST)
        ext_map = {'pdf': 'pdf', 'excel': 'xlsx', 'csv': 'csv'}
        ext = ext_map.get(report.format, report.format)
        safe_name = report.name.replace(' ', '_')
        return FileResponse(
            report.file.open(), as_attachment=True,
            filename=f'{safe_name}.{ext}'
        )

    @action(detail=True, methods=['post'])
    def email(self, request, pk=None):
        """Send the generated report file via email."""
        report = self.get_object()
        if not can_generate_report(request.user, report.report_type):
            return Response({'error': 'You do not have permission to email this report type on your current plan.'}, status=status.HTTP_403_FORBIDDEN)
        if not report.file or report.status != 'ready':
            return Response({'error': 'Report file is not generated yet.'}, status=status.HTTP_400_BAD_REQUEST)
            
        email_to = request.data.get('email', request.user.email)
        if not email_to:
            return Response({'error': 'No email address provided.'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            # Convert file formats
            ext_map = {'pdf': 'pdf', 'excel': 'xlsx', 'csv': 'csv'}
            ext = ext_map.get(report.format, report.format)
            safe_name = report.name.replace(' ', '_')
            filename = f'{safe_name}.{ext}'
            
            # Read file data
            report.file.open()
            file_content = report.file.read()
            report.file.close()
            
            # Create attachments structure expected by Django's EmailMultiAlternatives
            # Or pass it through our custom send_email function if it supports attachments.
            # Assuming our email service supports passing attachments. 
            # If not, we will need to bypass it or enhance it.
            # Let's use django's core mail directly for reports to ensure attachment works.
            from django.core.mail import EmailMultiAlternatives
            from django.conf import settings
            from django.template.loader import render_to_string
            
            sys = SystemSettings.objects.first()
            platform_name = sys.platform_name if sys else 'InsightFlow'
            subject = f'Report: {report.name}'
            body = f'Please find attached the report "{report.name}" generated from {platform_name}.'
            
            msg = EmailMultiAlternatives(
                subject=subject,
                body=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[email_to]
            )
            
            mime_type = 'application/pdf' if ext == 'pdf' else 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' if ext == 'xlsx' else 'text/csv'
            msg.attach(filename, file_content, mime_type)
            msg.send()
            
            return Response({'message': 'Report emailed successfully'})
        except Exception as exc:
            import traceback
            traceback.print_exc()
            return Response({'error': str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # ── Platform Statistics Preview API ─────────────────────────────────────

    @action(detail=False, methods=['get'], url_path='platform-stats')
    def platform_stats(self, request):
        """
        Live preview endpoint — returns JSON stats for the platform report preview
        panel without generating a file.
        GET /api/reports/reports/platform-stats/?report_type=platform_companies&period=month
        """
        if not request.user.is_platform_owner:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)

        report_type = request.query_params.get('report_type', 'platform_companies')
        start, end = _parse_date_range(request)
        engine = _get_engine(request)

        try:
            data = self._build_preview_stats(report_type, start, end, engine)
            return Response({
                'report_type': report_type,
                'period': {'start': str(start), 'end': str(end)},
                'stats': data,
            })
        except Exception as exc:
            return Response({'error': str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _build_preview_stats(self, report_type, start, end, engine):
        """Return a list of {label, value, icon, color} dicts for the preview panel."""
        if report_type == 'platform_companies':
            qs = Company.objects
            in_range = qs.filter(created_at__date__gte=start, created_at__date__lte=end)
            return [
                {'label': 'Total Companies',     'value': qs.count(),                           'icon': 'fa-building',     'color': '#B87333'},
                {'label': 'Active',              'value': qs.filter(status='active').count(),    'icon': 'fa-check-circle', 'color': '#16a34a'},
                {'label': 'Trial',               'value': qs.filter(status='trial').count(),     'icon': 'fa-clock',        'color': '#D4A017'},
                {'label': 'Suspended',           'value': qs.filter(status='suspended').count(), 'icon': 'fa-pause-circle', 'color': '#f97316'},
                {'label': 'Blocked',             'value': qs.filter(status='blocked').count(),   'icon': 'fa-ban',          'color': '#ef4444'},
                {'label': 'New (This Period)',    'value': in_range.count(),                     'icon': 'fa-plus-circle',  'color': '#8b5cf6'},
            ]

        if report_type == 'platform_subscriptions':
            qs = Subscription.objects
            return [
                {'label': 'Total Subscriptions', 'value': qs.count(),                          'icon': 'fa-credit-card',  'color': '#B87333'},
                {'label': 'Active',              'value': qs.filter(status='active').count(),   'icon': 'fa-check-circle', 'color': '#16a34a'},
                {'label': 'Trial',               'value': qs.filter(status='trial').count(),    'icon': 'fa-clock',        'color': '#D4A017'},
                {'label': 'Expired',             'value': qs.filter(status='expired').count(),  'icon': 'fa-times-circle', 'color': '#ef4444'},
                {'label': 'Suspended',           'value': qs.filter(status='suspended').count(),'icon': 'fa-pause-circle', 'color': '#f97316'},
                {'label': 'Plans Available',     'value': PricingPlan.objects.filter(is_active=True).count(), 'icon': 'fa-tags', 'color': '#8b5cf6'},
            ]

        if report_type == 'platform_payments':
            qs = Payment.objects
            paid_total = qs.filter(status='paid').aggregate(t=Sum('amount'))['t'] or 0
            pending_total = qs.filter(status='pending').aggregate(t=Sum('amount'))['t'] or 0
            return [
                {'label': 'Total Payments',   'value': qs.count(),                               'icon': 'fa-money-bill',   'color': '#B87333'},
                {'label': 'Paid',             'value': qs.filter(status='paid').count(),          'icon': 'fa-check-circle', 'color': '#16a34a'},
                {'label': 'Pending',          'value': qs.filter(status='pending').count(),       'icon': 'fa-clock',        'color': '#D4A017'},
                {'label': 'Partially Paid',   'value': qs.filter(status='partially_paid').count(),'icon': 'fa-adjust',       'color': '#f97316'},
                {'label': 'Paid Revenue',     'value': engine.fmt_currency(paid_total),           'icon': 'fa-indian-rupee-sign', 'color': '#16a34a'},
                {'label': 'Pending Amount',   'value': engine.fmt_currency(pending_total),        'icon': 'fa-hourglass',   'color': '#ef4444'},
            ]

        if report_type == 'platform_revenue':
            paid = Payment.objects.filter(status='paid')
            total_rev = paid.aggregate(t=Sum('amount'))['t'] or 0
            period_rev = paid.filter(
                paid_date__date__gte=start, paid_date__date__lte=end
            ).aggregate(t=Sum('amount'))['t'] or 0
            return [
                {'label': 'Total Revenue',      'value': engine.fmt_currency(total_rev),   'icon': 'fa-chart-bar',       'color': '#B87333'},
                {'label': 'Period Revenue',      'value': engine.fmt_currency(period_rev),  'icon': 'fa-calendar-check',  'color': '#16a34a'},
                {'label': 'Paid Transactions',   'value': paid.count(),                     'icon': 'fa-money-bill',      'color': '#D4A017'},
                {'label': 'Active Plans',        'value': PricingPlan.objects.filter(is_active=True).count(), 'icon': 'fa-tags', 'color': '#8b5cf6'},
            ]

        if report_type == 'platform_summary':
            total_rev = Payment.objects.filter(status='paid').aggregate(t=Sum('amount'))['t'] or 0
            return [
                {'label': 'Companies',       'value': Company.objects.count(),                     'icon': 'fa-building',      'color': '#B87333'},
                {'label': 'Subscriptions',   'value': Subscription.objects.count(),                'icon': 'fa-credit-card',   'color': '#D4A017'},
                {'label': 'Payments',        'value': Payment.objects.count(),                     'icon': 'fa-money-bill',    'color': '#16a34a'},
                {'label': 'Total Revenue',   'value': engine.fmt_currency(total_rev),              'icon': 'fa-chart-bar',     'color': '#8b5cf6'},
                {'label': 'Active Companies','value': Company.objects.filter(status='active').count(), 'icon': 'fa-check-circle', 'color': '#16a34a'},
                {'label': 'Active Plans',    'value': PricingPlan.objects.filter(is_active=True).count(), 'icon': 'fa-tags',  'color': '#f97316'},
            ]

        return []
