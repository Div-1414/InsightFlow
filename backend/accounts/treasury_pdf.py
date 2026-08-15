"""
Treasury Passbook Builder
==========================
Centralized PDF generation service for all Treasury passbooks.

Architecture:
- Used by BOTH TreasuryViewSet (Inventory Plan) and SuiteTreasuryViewSet (Business Suite).
- Future treasury modules must also reuse this single builder.
- Delegates all rendering to the existing ReportEngine (reports/engine.py).
- This class only prepares data; ReportEngine handles PDF output.

Future-ready stubs (not implemented):
- export_format param reserved for Excel/CSV support.
- email_to param reserved for email delivery.
"""

import io
import logging
from datetime import date, timedelta
from decimal import Decimal

from django.utils import timezone as tz
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
)

from reports.engine import ReportEngine

logger = logging.getLogger(__name__)


# -- Period helpers -------------------------------------------------------------

def resolve_period(period: str, date_from_str: str = None, date_to_str: str = None):
    """
    Resolve a period keyword to (start_date, end_date, label).
    Returns (None, None, 'All Transactions') for period='all'.
    """
    today = date.today()

    if period == 'today':
        return today, today, today.strftime('%d %B %Y')

    if period == 'yesterday':
        y = today - timedelta(days=1)
        return y, y, y.strftime('%d %B %Y')

    if period == 'this_week':
        start = today - timedelta(days=today.weekday())
        return start, today, f"{start.strftime('%d %b')} - {today.strftime('%d %b %Y')}"

    if period == 'last_week':
        start = today - timedelta(days=today.weekday() + 7)
        end = start + timedelta(days=6)
        return start, end, f"{start.strftime('%d %b')} - {end.strftime('%d %b %Y')}"

    if period == 'this_month':
        start = today.replace(day=1)
        return start, today, today.strftime('%B %Y')

    if period == 'last_month':
        first_this = today.replace(day=1)
        last_prev = first_this - timedelta(days=1)
        start = last_prev.replace(day=1)
        return start, last_prev, last_prev.strftime('%B %Y')

    if period == 'financial_year':
        fy_start_year = today.year if today.month >= 4 else today.year - 1
        start = date(fy_start_year, 4, 1)
        label = f"FY {fy_start_year}\u2013{str(fy_start_year + 1)[2:]}"
        return start, today, label

    if period == 'all':
        return None, None, 'All Transactions'

    if period == 'custom':
        if not date_from_str or not date_to_str:
            raise ValueError("Custom period requires both date_from and date_to.")
        from datetime import datetime
        try:
            start = datetime.strptime(date_from_str, '%Y-%m-%d').date()
            end = datetime.strptime(date_to_str, '%Y-%m-%d').date()
        except ValueError:
            raise ValueError("Invalid date format. Use YYYY-MM-DD.")
        if start > end:
            raise ValueError("date_from must be on or before date_to.")
        return start, end, f"{start.strftime('%d %b %Y')} \u2013 {end.strftime('%d %b %Y')}"

    raise ValueError(
        f"Unknown period '{period}'. Valid: today, yesterday, this_week, last_week, "
        "this_month, last_month, financial_year, all, custom."
    )


def build_filename(period: str, date_from=None, date_to=None) -> str:
    """Generate a descriptive filename for the passbook PDF."""
    prefix = "Treasury_Passbook"
    today = date.today()

    if period == 'today':
        return f"{prefix}_{today.strftime('%Y-%m-%d')}.pdf"
    if period == 'yesterday':
        y = today - timedelta(days=1)
        return f"{prefix}_{y.strftime('%Y-%m-%d')}.pdf"
    if period == 'this_week':
        start = today - timedelta(days=today.weekday())
        return f"{prefix}_{start.strftime('%Y-%m-%d')}_to_{today.strftime('%Y-%m-%d')}.pdf"
    if period == 'last_week':
        start = today - timedelta(days=today.weekday() + 7)
        end = start + timedelta(days=6)
        return f"{prefix}_{start.strftime('%Y-%m-%d')}_to_{end.strftime('%Y-%m-%d')}.pdf"
    if period == 'this_month':
        return f"{prefix}_{today.strftime('%B_%Y')}.pdf"
    if period == 'last_month':
        first_this = today.replace(day=1)
        last_prev = first_this - timedelta(days=1)
        return f"{prefix}_{last_prev.strftime('%B_%Y')}.pdf"
    if period == 'financial_year':
        fy_year = today.year if today.month >= 4 else today.year - 1
        return f"{prefix}_FY{fy_year}-{str(fy_year + 1)[2:]}.pdf"
    if period == 'all':
        return f"{prefix}_All_Transactions.pdf"
    if period == 'custom' and date_from and date_to:
        return f"{prefix}_{date_from.strftime('%Y-%m-%d')}_to_{date_to.strftime('%Y-%m-%d')}.pdf"
    return f"{prefix}_{today.strftime('%Y-%m-%d')}.pdf"


# -- Main Builder ---------------------------------------------------------------

class TreasuryPassbookBuilder:
    """
    Generates a professional bank-statement-style Treasury Passbook PDF.

    This is the ONLY passbook generator for all treasury types.
    Both TreasuryViewSet (Inventory Plan) and SuiteTreasuryViewSet (Business Suite)
    must call this builder. Future modules must also reuse it.

    Rendering is fully delegated to the existing ReportEngine.
    """

    TREASURY_TYPE_LABELS = {
        'inventory': 'Business Treasury \u2014 Inventory Plan',
        'suite':     'Business Suite Treasury',
    }

    def __init__(
        self,
        company,
        transactions,           # list of dicts
        opening_balance: Decimal,
        period_label: str,
        date_from,
        date_to,
        generated_by,
        treasury_type: str = 'inventory',
        export_format: str = 'pdf',   # Future: 'excel', 'csv'
        email_to: str = None,         # Future: email delivery
    ):
        self.company = company
        self.transactions = list(transactions)
        self.opening_balance = Decimal(str(opening_balance))
        self.period_label = period_label
        self.date_from = date_from
        self.date_to = date_to
        self.generated_by = generated_by
        self.treasury_type = treasury_type
        self.export_format = export_format
        self.email_to = email_to

        brand_color = getattr(company, 'brand_color', None) or '#1A56DB'
        self.engine = ReportEngine(brand_color=brand_color, company=company)

    # -- Calculations -----------------------------------------------------------

    def _compute_summary(self) -> dict:
        total_credits = Decimal('0.00')
        total_debits  = Decimal('0.00')
        for tx in self.transactions:
            amount = Decimal(str(tx.get('amount', 0)))
            if tx.get('transaction_type', 'in') == 'in':
                total_credits += amount
            else:
                total_debits += amount
        net_cash_flow   = total_credits - total_debits
        closing_balance = self.opening_balance + net_cash_flow
        return {
            'opening_balance': self.opening_balance,
            'total_credits':   total_credits,
            'total_debits':    total_debits,
            'net_cash_flow':   net_cash_flow,
            'closing_balance': closing_balance,
            'total_tx_count':  len(self.transactions),
        }

    # -- Watermark / Footer -----------------------------------------------------

    def _make_footer(self):
        engine = self.engine

        def _draw(canvas, doc):
            canvas.saveState()

            # Subtle diagonal watermark
            canvas.saveState()
            canvas.setFont('Helvetica', 38)
            canvas.setFillColor(colors.HexColor('#E2E8F0'))
            canvas.setFillAlpha(0.15)
            canvas.translate(doc.width / 2 + 0.5 * inch, doc.height / 2)
            canvas.rotate(35)
            canvas.drawCentredString(0, 0, 'InsightFlow')
            canvas.restoreState()

            # Footer rule
            canvas.setStrokeColor(colors.HexColor('#CBD5E1'))
            canvas.setLineWidth(0.5)
            canvas.line(0.5 * inch, 0.45 * inch, doc.width + 0.5 * inch, 0.45 * inch)

            c_name = engine.company.name if engine.company else 'InsightFlow'
            footer_left  = f'Generated by InsightFlow  |  {c_name}  |  Confidential'
            footer_right = f'Page {doc.page}'

            canvas.setFont('Helvetica', 7)
            canvas.setFillColor(colors.HexColor('#94A3B8'))
            canvas.drawString(0.5 * inch, 0.28 * inch, footer_left)
            canvas.drawRightString(doc.width + 0.5 * inch, 0.28 * inch, footer_right)
            canvas.restoreState()

        return _draw

    # -- PDF Element Builder ----------------------------------------------------

    def _build_elements(self, styles, summary) -> list:
        elements = []
        engine   = self.engine
        fmt      = engine.fmt_currency
        brand    = engine._hex_color
        avail_w  = A4[0] - inch  # usable width (1-inch total margins)

        now_str = tz.now().strftime('%d %b %Y, %H:%M')
        treasury_label = self.TREASURY_TYPE_LABELS.get(self.treasury_type, 'Treasury')

        generated_by_name = 'System'
        if self.generated_by:
            full = getattr(self.generated_by, 'get_full_name', lambda: '')()
            generated_by_name = full or getattr(self.generated_by, 'username', 'System')

        # -- Company Header Table ----------------------------------------------
        company = self.company
        left_lines = [f'<b>{company.name}</b>']
        for field, label in [
            ('address', None), ('city', None), ('phone', 'Phone'), ('email', 'Email'), ('gst_number', 'GST'),
        ]:
            val = (getattr(company, field, '') or '').strip()
            if val:
                left_lines.append(f'{label}: {val}' if label else val)

        right_lines = [
            f'<b>TREASURY PASSBOOK</b>',
            f'{treasury_label}',
            f'Period: {self.period_label}',
            f'Generated: {now_str}',
            f'By: {generated_by_name}',
        ]

        col_w = avail_w / 2
        hdr_table = Table(
            [[
                Paragraph('<br/>'.join(left_lines),  styles['MetaLeft']),
                Paragraph('<br/>'.join(right_lines), styles['MetaRight']),
            ]],
            colWidths=[col_w, col_w]
        )
        hdr_table.setStyle(TableStyle([
            ('VALIGN',         (0, 0), (-1, -1), 'TOP'),
            ('TOPPADDING',     (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING',  (0, 0), (-1, -1), 10),
        ]))
        elements.append(hdr_table)
        elements.append(HRFlowable(width='100%', thickness=1.5, color=brand, spaceAfter=12))

        # Report title
        elements.append(Paragraph(f'Treasury Passbook \u2014 {treasury_label}', styles['BrandTitle']))
        elements.append(Paragraph(f'Statement Period: {self.period_label}', styles['SubTitle']))
        elements.append(Spacer(1, 0.18 * inch))

        # -- Financial Summary Box ---------------------------------------------
        elements.append(Paragraph('Financial Summary', styles['SectionHeading']))
        elements.append(Spacer(1, 0.05 * inch))

        lbl_colors = [
            colors.HexColor('#1E3A5F'),  # Opening
            colors.HexColor('#15803D'),  # Credits
            colors.HexColor('#B91C1C'),  # Debits
            colors.HexColor('#374151'),  # Net
            colors.HexColor('#1D4ED8'),  # Closing
        ]
        summary_items = [
            ('Opening Balance',          summary['opening_balance']),
            ('Total Credits (Cash In)',   summary['total_credits']),
            ('Total Debits (Cash Out)',   summary['total_debits']),
            ('Net Cash Flow',            summary['net_cash_flow']),
            ('Closing Balance',          summary['closing_balance']),
        ]
        sum_data = []
        for i, (lbl, val) in enumerate(summary_items):
            is_closing = (i == 4)
            c = lbl_colors[i]
            lbl_p = Paragraph(
                f'<font color="{c.hexval().replace("0x", "#")}"><b>{lbl}</b></font>',
                ParagraphStyle('sl', parent=styles['Normal'], fontSize=9, leading=14)
            )
            val_p = Paragraph(
                f'<font color="{c.hexval().replace("0x", "#")}"><b>{fmt(val)}</b></font>',
                ParagraphStyle('sv', parent=styles['Normal'], fontSize=10 if is_closing else 9,
                               leading=14, alignment=TA_RIGHT)
            )
            sum_data.append([lbl_p, val_p])

        sum_tbl = Table(sum_data, colWidths=[avail_w * 0.6, avail_w * 0.4])
        sum_tbl.setStyle(TableStyle([
            ('BACKGROUND',    (0, 0), (-1, 3),  colors.HexColor('#F8FAFC')),
            ('BACKGROUND',    (0, 4), (-1, 4),  colors.HexColor('#EFF6FF')),
            ('BOX',           (0, 0), (-1, -1), 1.5, brand),
            ('INNERGRID',     (0, 0), (-1, -1), 0.4, colors.HexColor('#DDE3EA')),
            ('TOPPADDING',    (0, 0), (-1, -1), 7),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
            ('LEFTPADDING',   (0, 0), (-1, -1), 10),
            ('RIGHTPADDING',  (0, 0), (-1, -1), 10),
            ('VALIGN',        (0, 0), (-1, -1), 'MIDDLE'),
            ('LINEABOVE',     (0, 4), (-1, 4),  1.5, brand),
        ]))
        elements.append(sum_tbl)
        elements.append(Spacer(1, 0.25 * inch))

        # -- Transaction Table -------------------------------------------------
        elements.append(Paragraph('Transaction Statement', styles['SectionHeading']))
        elements.append(Spacer(1, 0.05 * inch))

        if not self.transactions:
            elements.append(Paragraph(
                '<i>No transactions found for the selected period.</i>',
                styles['Normal']
            ))
        else:
            col_widths = [
                avail_w * 0.09,  # Date
                avail_w * 0.12,  # Category
                avail_w * 0.14,  # Source
                avail_w * 0.21,  # Remarks
                avail_w * 0.09,  # Debit
                avail_w * 0.09,  # Credit
                avail_w * 0.13,  # Balance
                avail_w * 0.13,  # By
            ]
            tx_data = [[
                Paragraph('<b>Date</b>',           styles['TableCell']),
                Paragraph('<b>Category</b>',       styles['TableCell']),
                Paragraph('<b>Source / Ref</b>',   styles['TableCell']),
                Paragraph('<b>Remarks</b>',        styles['TableCell']),
                Paragraph('<b>Debit</b>',          styles['TableCellRight']),
                Paragraph('<b>Credit</b>',         styles['TableCellRight']),
                Paragraph('<b>Balance</b>',        styles['TableCellRight']),
                Paragraph('<b>Created By</b>',     styles['TableCell']),
            ]]
            for tx in self.transactions:
                is_out  = tx.get('transaction_type', 'in') == 'out'
                amount  = Decimal(str(tx.get('amount', 0)))
                running = Decimal(str(tx.get('running_balance', 0)))

                debit_str  = fmt(amount) if is_out  else ''
                credit_str = fmt(amount) if not is_out else ''
                debit_p    = Paragraph(
                    f'<font color="#B91C1C">{debit_str}</font>'  if debit_str  else '<font color="#9CA3AF">\u2014</font>',
                    styles['TableCellRight']
                )
                credit_p   = Paragraph(
                    f'<font color="#15803D">{credit_str}</font>' if credit_str else '<font color="#9CA3AF">\u2014</font>',
                    styles['TableCellRight']
                )
                tx_data.append([
                    Paragraph(str(tx.get('date', '')),                    styles['TableCell']),
                    Paragraph(str(tx.get('category_display', '')),        styles['TableCell']),
                    Paragraph(str(tx.get('transaction_source', '') or ''), styles['TableCell']),
                    Paragraph(str(tx.get('remarks', '') or '\u2014'),      styles['TableCell']),
                    debit_p,
                    credit_p,
                    Paragraph(f'<b>{fmt(running)}</b>',                   styles['TableCellRight']),
                    Paragraph(str(tx.get('created_by_name', '') or '\u2014'), styles['TableCell']),
                ])

            tx_tbl = Table(tx_data, colWidths=col_widths, repeatRows=1, splitByRow=True)
            tx_tbl.setStyle(TableStyle([
                ('BACKGROUND',     (0, 0), (-1, 0),  brand),
                ('TEXTCOLOR',      (0, 0), (-1, 0),  colors.white),
                ('FONTNAME',       (0, 0), (-1, 0),  'Helvetica-Bold'),
                ('FONTSIZE',       (0, 0), (-1, 0),  8),
                ('TOPPADDING',     (0, 0), (-1, 0),  7),
                ('BOTTOMPADDING',  (0, 0), (-1, 0),  7),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F8FF')]),
                ('GRID',           (0, 0), (-1, -1), 0.4, colors.HexColor('#D1D5DB')),
                ('TOPPADDING',     (0, 1), (-1, -1), 5),
                ('BOTTOMPADDING',  (0, 1), (-1, -1), 5),
                ('LEFTPADDING',    (0, 0), (-1, -1), 4),
                ('RIGHTPADDING',   (0, 0), (-1, -1), 4),
                ('VALIGN',         (0, 0), (-1, -1), 'TOP'),
                ('FONTSIZE',       (0, 1), (-1, -1), 7.5),
            ]))
            elements.append(tx_tbl)

        elements.append(Spacer(1, 0.3 * inch))

        # -- Final Summary Page ------------------------------------------------
        elements.append(PageBreak())
        elements.append(Paragraph('Statement Summary', styles['SectionHeading']))
        elements.append(Spacer(1, 0.08 * inch))

        final_rows = [
            ['Metric', 'Value'],
            ['Total Transactions',      str(summary['total_tx_count'])],
            ['Total Credits (Cash In)', fmt(summary['total_credits'])],
            ['Total Debits (Cash Out)', fmt(summary['total_debits'])],
            ['Net Cash Flow',           fmt(summary['net_cash_flow'])],
            ['Opening Balance',         fmt(summary['opening_balance'])],
            ['Closing Balance',         fmt(summary['closing_balance'])],
        ]
        engine._pdf_section(elements, styles, title='', data=final_rows, col_widths=[3, 2])

        # Disclaimer
        elements.append(Spacer(1, 0.15 * inch))
        elements.append(HRFlowable(width='100%', thickness=0.5,
                                   color=colors.HexColor('#CBD5E1'), spaceAfter=8))
        elements.append(Paragraph(
            'This statement was automatically generated by InsightFlow and reflects the Treasury '
            'records available at the time of generation. For queries, please contact your system administrator.',
            ParagraphStyle(
                'Disc', parent=styles['Normal'],
                fontSize=7.5, textColor=colors.HexColor('#64748B'),
                alignment=TA_CENTER, leading=11, spaceBefore=4
            )
        ))
        return elements

    # -- Public API -------------------------------------------------------------

    def generate(self) -> tuple:
        """
        Generate the passbook PDF.
        Returns: (pdf_bytes: bytes, summary: dict)
        """
        summary  = self._compute_summary()
        styles   = self.engine._get_pdf_styles()
        on_page  = self._make_footer()
        elements = self._build_elements(styles, summary)

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer, pagesize=A4,
            topMargin=0.5 * inch, bottomMargin=0.75 * inch,
            leftMargin=0.5 * inch, rightMargin=0.5 * inch,
        )
        doc.build(elements, onFirstPage=on_page, onLaterPages=on_page)
        buffer.seek(0)
        return buffer.read(), summary
