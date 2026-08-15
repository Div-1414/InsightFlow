from decimal import Decimal
from django.db.models import Sum, Count
from accounts.models import SuiteTreasury
from reports.data_builders import _fmt_currency, _fmt_date


def build_suite_treasury_executive_summary(engine, company, start, end, filters):
    qs = SuiteTreasury.objects.filter(company=company)
    
    # Calculate balance before start date
    prior_qs = qs.filter(date__lt=start)
    prior_in = prior_qs.filter(transaction_type='in').aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
    prior_out = prior_qs.filter(transaction_type='out').aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
    opening_balance = prior_in - prior_out
    
    # Inflows and Outflows within period
    period_qs = qs.filter(date__gte=start, date__lte=end)
    cash_in = period_qs.filter(transaction_type='in').aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
    cash_out = period_qs.filter(transaction_type='out').aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
    
    net_movement = cash_in - cash_out
    ending_balance = opening_balance + net_movement
    
    rows = [
        ['Metric', 'Amount (₹)'],
        ['Opening Treasury Balance', _fmt_currency(engine, opening_balance)],
        ['Period Cash Inflows (+)', _fmt_currency(engine, cash_in)],
        ['Period Cash Outflows (-)', _fmt_currency(engine, cash_out)],
        ['Net Treasury Cash Movement', _fmt_currency(engine, net_movement)],
        ['Ending Treasury Balance', _fmt_currency(engine, ending_balance)],
    ]
    return [{
        'title': f'Business Suite Treasury - Executive Summary ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})',
        'data': rows,
        'col_widths': [4.0, 4.0]
    }]


def build_suite_treasury_cash_flow_statement(engine, company, start, end, filters):
    # Retrieve all transactions up to end date to compute chronological running balance
    all_qs = SuiteTreasury.objects.filter(company=company, date__lte=end).order_by('date', 'created_at', 'id')
    
    rows = [['Date', 'Category', 'Type', 'Amount', 'Running Balance', 'Source / Remarks']]
    running = Decimal('0.00')
    period_in = Decimal('0.00')
    period_out = Decimal('0.00')
    count = 0
    
    for tx in all_qs:
        amt = tx.amount or Decimal('0.00')
        if tx.transaction_type == 'in':
            running += amt
        else:
            running -= amt
            
        if tx.date >= start:
            count += 1
            if tx.transaction_type == 'in':
                period_in += amt
            else:
                period_out += amt
            rows.append([
                engine.fmt_datetime(tx.date) if hasattr(engine, 'fmt_datetime') else str(tx.date),
                tx.get_category_display(),
                tx.get_transaction_type_display(),
                _fmt_currency(engine, amt),
                _fmt_currency(engine, running),
                tx.transaction_source or tx.remarks or '—'
            ])
            
    summary_encoded = (
        f"TOTAL_SUMMARY_BLOCK||"
        f"Transactions:{count}||"
        f"Inflows:{_fmt_currency(engine, period_in)}||"
        f"Outflows:{_fmt_currency(engine, period_out)}||"
        f"Ending Balance:{_fmt_currency(engine, running)}"
    )
    rows.append([summary_encoded])
    return [{
        'title': f'Business Suite Treasury - Cash Flow Statement ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})',
        'data': rows,
        'col_widths': [1.5, 2.0, 1.2, 1.5, 1.8, 3.0]
    }]


def build_suite_treasury_inflow_analysis(engine, company, start, end, filters):
    in_qs = SuiteTreasury.objects.filter(
        company=company,
        transaction_type='in',
        date__gte=start,
        date__lte=end
    )
    
    total_in = in_qs.aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
    agg = in_qs.values('category').annotate(
        tx_count=Count('id'),
        total_amount=Sum('amount')
    ).order_by('-total_amount')
    
    cat_map = dict(SuiteTreasury.CATEGORY_CHOICES)
    rows = [['Inflow Category', 'Transactions', 'Total Inflow', '% of Total Inflows']]
    
    for item in agg:
        amt = item['total_amount'] or Decimal('0.00')
        pct = float((amt / total_in) * Decimal('100.0')) if total_in > Decimal('0.00') else 0.0
        rows.append([
            cat_map.get(item['category'], item['category']),
            str(item['tx_count']),
            _fmt_currency(engine, amt),
            f"{pct:.1f}%"
        ])
        
    rows.append([
        f"TOTAL_SUMMARY_BLOCK||"
        f"Categories:{len(agg)}||"
        f"Total Inflows:{_fmt_currency(engine, total_in)}"
    ])
    return [{
        'title': f'Business Suite Treasury - Inflow Analysis ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})',
        'data': rows,
        'col_widths': [3.0, 1.5, 2.0, 1.5]
    }]


def build_suite_treasury_outflow_analysis(engine, company, start, end, filters):
    out_qs = SuiteTreasury.objects.filter(
        company=company,
        transaction_type='out',
        date__gte=start,
        date__lte=end
    )
    
    total_out = out_qs.aggregate(t=Sum('amount'))['t'] or Decimal('0.00')
    agg = out_qs.values('category').annotate(
        tx_count=Count('id'),
        total_amount=Sum('amount')
    ).order_by('-total_amount')
    
    cat_map = dict(SuiteTreasury.CATEGORY_CHOICES)
    rows = [['Outflow Category', 'Transactions', 'Total Outflow', '% of Total Outflows']]
    
    for item in agg:
        amt = item['total_amount'] or Decimal('0.00')
        pct = float((amt / total_out) * Decimal('100.0')) if total_out > Decimal('0.00') else 0.0
        rows.append([
            cat_map.get(item['category'], item['category']),
            str(item['tx_count']),
            _fmt_currency(engine, amt),
            f"{pct:.1f}%"
        ])
        
    rows.append([
        f"TOTAL_SUMMARY_BLOCK||"
        f"Categories:{len(agg)}||"
        f"Total Outflows:{_fmt_currency(engine, total_out)}"
    ])
    return [{
        'title': f'Business Suite Treasury - Outflow Analysis ({_fmt_date(engine, start)} - {_fmt_date(engine, end)})',
        'data': rows,
        'col_widths': [3.0, 1.5, 2.0, 1.5]
    }]
