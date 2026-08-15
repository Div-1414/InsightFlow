"""
reports/data_builders.py
========================
Modular, reusable data builders for all Company Report types.
These functions query the database efficiently and return data 
formatted for the ReportEngine sections.
"""

from django.db.models import Sum, Count, F, Q, ExpressionWrapper, DecimalField
from django.db.models.functions import TruncDate, TruncWeek, TruncMonth
from decimal import Decimal

from inventory.models import Product, StockMovement, Supplier, PurchaseOrder
from sales.models import Sale, SaleItem, Customer


def _fmt_currency(engine, value):
    return engine.fmt_currency(value) if value is not None else engine.fmt_currency(0)

def _fmt_date(engine, value):
    return engine.fmt_date(value)

# ── INVENTORY REPORTS ────────────────────────────────────────────────────────

def build_inventory_current(engine, company, start, end, filters):
    qs = Product.objects.filter(company=company)
    if 'category' in filters and filters['category']:
        qs = qs.filter(category_id=filters['category'])
    if 'supplier' in filters and filters['supplier']:
        qs = qs.filter(supplier_id=filters['supplier'])

    rows = [['SKU', 'Product', 'Category', 'Stock', 'Unit Price']]
    for p in qs[:1000]:
        rows.append([
            p.sku, p.name,
            p.category.name if p.category else '—',
            str(p.quantity_in_stock),
            _fmt_currency(engine, p.unit_price)
        ])
    return [{'title': 'Current Inventory', 'data': rows, 'col_widths': [1.5, 2.5, 1.5, 1.0, 1.5]}]


def build_inventory_valuation(engine, company, start, end, filters):
    qs = Product.objects.filter(company=company, quantity_in_stock__gt=0)
    
    rows = [['SKU', 'Product', 'Stock', 'Unit Price', 'Total Value']]
    total_val = Decimal(0)
    for p in qs[:1000]:
        val = p.stock_value or Decimal(0)
        total_val += val
        rows.append([
            p.sku, p.name,
            str(p.quantity_in_stock),
            _fmt_currency(engine, p.unit_price),
            _fmt_currency(engine, val)
        ])
    
    summary_encoded = (
        f"TOTAL_SUMMARY_BLOCK||"
        f"Total SKUs:{len(rows) - 1}||"
        f"Total Valuation:{_fmt_currency(engine, total_val)}"
    )
    rows.append([summary_encoded])
    return [{'title': 'Stock Valuation Report', 'data': rows, 'col_widths': [1.5, 2.5, 1.0, 1.5, 1.5]}]


def build_inventory_low_stock(engine, company, start, end, filters):
    qs = Product.objects.filter(company=company, quantity_in_stock__lte=F('low_stock_threshold'), quantity_in_stock__gt=0)
    
    rows = [['SKU', 'Product', 'Stock', 'Threshold', 'Status']]
    for p in qs[:1000]:
        rows.append([
            p.sku, p.name,
            str(p.quantity_in_stock),
            str(p.low_stock_threshold),
            'Low Stock'
        ])
    return [{'title': 'Low Stock Report', 'data': rows, 'col_widths': [1.5, 3.0, 1.0, 1.0, 1.5]}]


def build_inventory_out_of_stock(engine, company, start, end, filters):
    qs = Product.objects.filter(company=company, quantity_in_stock=0)
    
    rows = [['SKU', 'Product', 'Category', 'Supplier', 'Status']]
    for p in qs[:1000]:
        rows.append([
            p.sku, p.name,
            p.category.name if p.category else '—',
            p.supplier.name if p.supplier else '—',
            'Out of Stock'
        ])
    return [{'title': 'Out Of Stock Report', 'data': rows, 'col_widths': [1.5, 2.5, 1.5, 1.5, 1.0]}]


def build_inventory_movement(engine, company, start, end, filters):
    qs = StockMovement.objects.filter(company=company, created_at__date__gte=start, created_at__date__lte=end)
    if 'product' in filters and filters['product']:
        qs = qs.filter(product_id=filters['product'])

    qs = qs.select_related('product', 'warehouse').order_by('-created_at')
    
    rows = [['Date', 'Product', 'Type', 'Qty', 'Previous Stock', 'Reference']]
    for m in qs[:1000]:
        rows.append([
            engine.fmt_datetime(m.created_at),
            m.product.name if m.product else '—',
            m.get_movement_type_display(),
            str(m.quantity),
            str(m.previous_stock) if hasattr(m, 'previous_stock') else '—',
            m.reference_number or '—'
        ])
    return [{'title': f'Stock Movement ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})', 'data': rows, 'col_widths': [1.5, 2.5, 1.0, 0.8, 1.2, 1.0]}]


# ── SALES REPORTS ────────────────────────────────────────────────────────────

def _build_sales_detailed(engine, company, start, end, filters, title):
    qs = SaleItem.objects.filter(
        sale__company=company, 
        sale__sale_date__date__gte=start, 
        sale__sale_date__date__lte=end
    ).select_related('sale', 'sale__customer', 'product').order_by('-sale__sale_date')
    
    if 'customer' in filters and filters['customer']:
        qs = qs.filter(sale__customer_id=filters['customer'])
    if 'status' in filters and filters['status']:
        qs = qs.filter(sale__status=filters['status'])
    if 'product' in filters and filters['product']:
        qs = qs.filter(product_id=filters['product'])

    rows = [[
        'Invoice #', 'Sale Date', 'Customer', 'Product', 'Qty', 
        'Unit Price', 'Discount', 'Tax', 'Subtotal', 
        'Grand Total', 'Payment', 'Status'
    ]]
    
    unique_sales = set()
    total_qty = 0
    total_discount = Decimal(0)
    total_tax = Decimal(0)
    grand_revenue = Decimal(0)
    record_count = 0
    
    for item in qs[:1000]:
        s = item.sale
        record_count += 1
        
        # We only aggregate financial totals for completed sales to avoid double counting
        if s.status == 'completed':
            total_qty += item.quantity
            if s.id not in unique_sales:
                unique_sales.add(s.id)
                total_discount += s.discount or Decimal(0)
                total_tax += s.tax or Decimal(0)
                grand_revenue += s.grand_total or Decimal(0)
        
        # Zero fallbacks for display
        s_discount = s.discount if s.discount else Decimal('0.00')
        s_tax = s.tax if s.tax else Decimal('0.00')
        
        rows.append([
            s.invoice_number,
            engine.fmt_datetime(s.sale_date),
            s.customer.name if s.customer else '—',
            item.product.name if item.product else '—',
            str(item.quantity),
            _fmt_currency(engine, item.unit_price),
            _fmt_currency(engine, s_discount),
            _fmt_currency(engine, s_tax),
            _fmt_currency(engine, s.subtotal),
            _fmt_currency(engine, s.grand_total),
            'Paid' if s.status == 'completed' else 'Pending',
            s.get_status_display()
        ])
    
    # We pass summary data encoded in the final row. 
    # engine.py will pop this row out and render it beautifully.
    summary_encoded = (
        f"TOTAL_SUMMARY_BLOCK||"
        f"Total Records:{record_count}||"
        f"Quantity Sold:{total_qty}||"
        f"Total Discount:{_fmt_currency(engine, total_discount)}||"
        f"Total Tax:{_fmt_currency(engine, total_tax)}||"
        f"Grand Revenue:{_fmt_currency(engine, grand_revenue)}"
    )
    rows.append([summary_encoded])
    
    # We return normalized col width ratios which engine.py will scale to fit the page
    ratios = [1.0, 1.2, 1.4, 1.4, 0.5, 0.8, 0.8, 0.7, 0.9, 0.9, 0.8, 0.8]
    return [{'title': title, 'data': rows, 'col_widths': ratios}]


def build_sales_daily(engine, company, start, end, filters):
    return _build_sales_detailed(engine, company, start, end, filters, f'Daily Sales ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})')

def build_sales_weekly(engine, company, start, end, filters):
    return _build_sales_detailed(engine, company, start, end, filters, f'Weekly Sales ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})')

def build_sales_monthly(engine, company, start, end, filters):
    return _build_sales_detailed(engine, company, start, end, filters, f'Monthly Sales ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})')

def build_sales_custom(engine, company, start, end, filters):
    return _build_sales_detailed(engine, company, start, end, filters, f'Sales Details ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})')


# ── PURCHASE REPORTS ─────────────────────────────────────────────────────────

def build_purchase_history(engine, company, start, end, filters):
    qs = PurchaseOrder.objects.filter(company=company, order_date__date__gte=start, order_date__date__lte=end).order_by('-order_date')
    if 'supplier' in filters and filters['supplier']:
        qs = qs.filter(supplier_id=filters['supplier'])

    rows = [['Date', 'PO Number', 'Supplier', 'Status', 'Total Value']]
    total = Decimal(0)
    record_count = 0
    for p in qs[:1000]:
        val = p.total_amount or Decimal(0)
        if p.status in ['received', 'completed']:
            total += val
        record_count += 1
        rows.append([
            _fmt_date(engine, p.order_date),
            p.order_number,
            p.supplier.name if p.supplier else '—',
            p.get_status_display(),
            _fmt_currency(engine, val)
        ])
    
    summary_encoded = (
        f"TOTAL_SUMMARY_BLOCK||"
        f"Total Records:{record_count}||"
        f"Received Total:{_fmt_currency(engine, total)}"
    )
    rows.append([summary_encoded])
    return [{'title': f'Purchase History ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})', 'data': rows, 'col_widths': [1.5, 1.5, 2.5, 1.0, 1.5]}]

def build_purchase_supplier(engine, company, start, end, filters):
    qs = PurchaseOrder.objects.filter(company=company, order_date__date__gte=start, order_date__date__lte=end, status__in=['received', 'completed'])
    
    agg = qs.values('supplier__name').annotate(
        po_count=Count('id'),
        total_spent=Sum('total_amount')
    ).order_by('-total_spent')

    rows = [['Supplier Name', 'Completed POs', 'Total Spent']]
    for a in agg:
        rows.append([
            a['supplier__name'] or 'Unknown Supplier',
            str(a['po_count']),
            _fmt_currency(engine, a['total_spent'])
        ])
    return [{'title': f'Purchases by Supplier ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})', 'data': rows, 'col_widths': [3.0, 2.0, 3.0]}]


# ── CUSTOMER REPORTS ─────────────────────────────────────────────────────────

def build_customer_history(engine, company, start, end, filters):
    if 'customer' not in filters or not filters['customer']:
        return [{'title': 'Customer History', 'data': [['Error: Please select a customer filter.']]}]
        
    qs = Sale.objects.filter(
        company=company, 
        customer_id=filters['customer'], 
        sale_date__date__gte=start, 
        sale_date__date__lte=end
    ).order_by('-sale_date')
    
    rows = [['Date', 'Invoice #', 'Status', 'Total']]
    grand_total = Decimal(0)
    record_count = 0
    
    for s in qs[:1000]:
        if s.status == 'completed':
            grand_total += s.grand_total or Decimal(0)
        record_count += 1
        rows.append([
            engine.fmt_datetime(s.sale_date),
            s.invoice_number,
            s.get_status_display(),
            _fmt_currency(engine, s.grand_total)
        ])
        
    summary_encoded = (
        f"TOTAL_SUMMARY_BLOCK||"
        f"Total Records:{record_count}||"
        f"Completed Total:{_fmt_currency(engine, grand_total)}"
    )
    rows.append([summary_encoded])
    return [{'title': f'Customer Purchase History ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})', 'data': rows, 'col_widths': [2.0, 2.0, 2.0, 2.0]}]

def build_customer_top(engine, company, start, end, filters):
    qs = Sale.objects.filter(company=company, status='completed', sale_date__date__gte=start, sale_date__date__lte=end)
    
    agg = qs.values('customer__name', 'customer__email').annotate(
        orders=Count('id'),
        revenue=Sum('grand_total')
    ).order_by('-revenue')[:100]

    rows = [['Customer Name', 'Email', 'Total Orders', 'Revenue']]
    for a in agg:
        rows.append([
            a['customer__name'] or 'Guest / Walk-in',
            a['customer__email'] or '—',
            str(a['orders']),
            _fmt_currency(engine, a['revenue'])
        ])
    return [{'title': f'Top Customers ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})', 'data': rows, 'col_widths': [2.5, 2.5, 1.5, 1.5]}]


# ── FINANCIAL REPORTS ────────────────────────────────────────────────────────

def build_financial_revenue(engine, company, start, end, filters):
    sales = Sale.objects.filter(company=company, status='completed', sale_date__date__gte=start, sale_date__date__lte=end)
    
    agg = sales.aggregate(
        total_subtotal=Sum('subtotal'),
        total_tax=Sum('tax'),
        total_discount=Sum('discount'),
        total_revenue=Sum('grand_total')
    )
    
    rows = [
        ['Metric', 'Amount'],
        ['Gross Sales (Subtotal)', _fmt_currency(engine, agg['total_subtotal'])],
        ['Total Tax Collected', _fmt_currency(engine, agg['total_tax'])],
        ['Discounts Given', _fmt_currency(engine, agg['total_discount'])],
        ['Net Revenue', _fmt_currency(engine, agg['total_revenue'])],
    ]
    return [{'title': f'Revenue Summary ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})', 'data': rows, 'col_widths': [4.0, 4.0]}]

def build_financial_tax(engine, company, start, end, filters):
    sales = Sale.objects.filter(company=company, status='completed', sale_date__date__gte=start, sale_date__date__lte=end)
    agg = sales.annotate(period=TruncMonth('sale_date')).values('period').annotate(
        tax_collected=Sum('tax')
    ).order_by('period')

    rows = [['Month', 'Tax Collected']]
    total = Decimal(0)
    for a in agg:
        t = a['tax_collected'] or Decimal(0)
        total += t
        rows.append([
            a['period'].strftime('%b %Y') if a['period'] else '—',
            _fmt_currency(engine, t)
        ])
    
    rows.append(['TOTAL TAX', _fmt_currency(engine, total)])
    return [{'title': f'Tax Summary ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})', 'data': rows, 'col_widths': [4.0, 4.0]}]
