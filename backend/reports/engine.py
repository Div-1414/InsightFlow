"""
InsightFlow Shared Reporting Engine
=====================================
Provides reusable PDF, Excel, and CSV generation utilities used by both
Platform Owner reports and Company-level reports. Business logic stays
in each module's own views; this engine handles only the presentation layer.

Usage:
    from reports.engine import ReportEngine
    engine = ReportEngine(brand_color='#B87333', platform_name='InsightFlow')
    engine.build_pdf(elements_fn, report, buffer)
"""

import io
import csv as csv_module
from datetime import date, timedelta, datetime
from decimal import Decimal

import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph,
    Spacer, HRFlowable, PageBreak
)


# ── Color constants ─────────────────────────────────────────────────────────
BRAND_AMBER   = '#B87333'
BRAND_GOLD    = '#D4A017'
PDF_HEADER_BG = colors.HexColor('#1A1000')
PDF_ALT_ROW   = colors.HexColor('#FFFCF5')
PDF_GRID      = colors.HexColor('#E8D5B0')


class ReportEngine:
    """
    Shared report generation engine.
    Instantiate with brand metadata; call build_pdf / build_excel / build_csv.
    """

    def __init__(self, brand_color: str = BRAND_AMBER, platform_name: str = 'InsightFlow', company=None):
        self.company = company
        if self.company:
            self.brand_color = self.company.brand_color or brand_color
            self.platform_name = self.company.name
            
            # Map currency code to symbol
            curr_map = {'USD': '$', 'EUR': '€', 'GBP': '£', 'INR': '₹'}
            self.currency_symbol = self.company.currency or 'USD'
        else:
            self.brand_color = brand_color
            self.platform_name = platform_name
            self.currency_symbol = 'USD'
            
        try:
            self._hex_color = colors.HexColor(self.brand_color)
        except Exception:
            self._hex_color = colors.HexColor(BRAND_AMBER)

    # ── Date Utilities ──────────────────────────────────────────────────────

    @staticmethod
    def fmt_date(dt) -> str:
        """Format a date/datetime to DD Mon YYYY."""
        if dt is None:
            return 'N/A'
        if hasattr(dt, 'strftime'):
            return dt.strftime('%d %b %Y')
        return str(dt)

    @staticmethod
    def fmt_datetime(dt) -> str:
        """Format a datetime to DD Mon YYYY HH:MM."""
        if dt is None:
            return 'N/A'
        if hasattr(dt, 'strftime'):
            return dt.strftime('%d %b %Y %H:%M')
        return str(dt)

    def fmt_currency(self, value) -> str:
        """Format a decimal/float using the configured currency symbol."""
        if value is None:
            return f'{self.currency_symbol} 0.00'
        try:
            v = float(value)
            return f'{self.currency_symbol} {v:,.2f}'
        except (ValueError, TypeError):
            return f'{self.currency_symbol} 0.00'

    @staticmethod
    def get_date_range(period: str, period_start=None, period_end=None):
        """
        Return (start_date, end_date) for the given period keyword.
        Falls back to period_start/period_end if period == 'custom'.
        """
        today = date.today()

        if period == 'today':
            return today, today
        if period == 'week':
            start = today - timedelta(days=today.weekday())
            return start, today
        if period == 'month':
            return today.replace(day=1), today
        if period == 'quarter':
            quarter_start_month = ((today.month - 1) // 3) * 3 + 1
            return today.replace(month=quarter_start_month, day=1), today
        if period == 'year':
            return today.replace(month=1, day=1), today
        if period == 'custom' and period_start and period_end:
            return period_start, period_end
        # Default: this month
        return today.replace(day=1), today

    @staticmethod
    def get_filename(report_id, fmt: str) -> str:
        ext_map = {'excel': 'xlsx', 'csv': 'csv', 'pdf': 'pdf'}
        ext = ext_map.get(fmt, fmt)
        return f'reports/{report_id}.{ext}'

    # ── PDF Engine ──────────────────────────────────────────────────────────

    def _get_pdf_styles(self):
        styles = getSampleStyleSheet()
        brand = self._hex_color

        styles.add(ParagraphStyle(
            'BrandTitle', parent=styles['Heading1'],
            fontSize=18, textColor=brand,
            alignment=TA_LEFT, spaceAfter=4, leading=22,
            fontName='Helvetica-Bold'
        ))
        styles.add(ParagraphStyle(
            'SubTitle', parent=styles['Normal'],
            fontSize=11, textColor=colors.HexColor('#8B7355'),
            alignment=TA_LEFT, spaceAfter=2,
        ))
        styles.add(ParagraphStyle(
            'SectionHeading', parent=styles['Heading2'],
            fontSize=11, textColor=brand,
            spaceBefore=12, spaceAfter=6, leading=14,
            fontName='Helvetica-Bold'
        ))
        styles.add(ParagraphStyle(
            'MetaLeft', parent=styles['Normal'],
            fontSize=9, textColor=colors.HexColor('#34495E'),
            spaceAfter=3, leading=12
        ))
        styles.add(ParagraphStyle(
            'MetaRight', parent=styles['Normal'],
            fontSize=9, textColor=colors.HexColor('#34495E'),
            spaceAfter=3, leading=12, alignment=TA_RIGHT
        ))
        styles.add(ParagraphStyle(
            'Footer', parent=styles['Normal'],
            fontSize=7, textColor=colors.grey,
            alignment=TA_CENTER,
        ))
        styles.add(ParagraphStyle(
            'TableNote', parent=styles['Normal'],
            fontSize=8, textColor=colors.HexColor('#8B7355'),
            spaceAfter=4,
        ))
        styles.add(ParagraphStyle(
            'TableCell', parent=styles['Normal'],
            fontSize=8, leading=10, textColor=colors.black,
        ))
        styles.add(ParagraphStyle(
            'TableCellRight', parent=styles['Normal'],
            fontSize=8, leading=10, textColor=colors.black,
            alignment=TA_RIGHT
        ))
        styles.add(ParagraphStyle(
            'SummaryKey', parent=styles['Normal'],
            fontSize=9, leading=12, textColor=colors.black,
            fontName='Helvetica-Bold'
        ))
        styles.add(ParagraphStyle(
            'SummaryValue', parent=styles['Normal'],
            fontSize=9, leading=12, textColor=colors.HexColor('#2C3E50'),
            fontName='Helvetica-Bold', alignment=TA_RIGHT
        ))
        return styles

    def _create_footer(self, canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(colors.HexColor('#E8D5B0'))
        canvas.setLineWidth(0.5)
        canvas.line(0.5 * inch, 0.45 * inch, doc.width + 0.5 * inch, 0.45 * inch)
        
        from django.utils import timezone as tz
        year = tz.now().year
        c_name = self.company.name if self.company else self.platform_name
        footer_text = f'Generated by {c_name}  |  Powered by InsightFlow v2.1  |  © {year}'
        
        canvas.setFont('Helvetica', 7)
        canvas.setFillColor(colors.grey)
        
        canvas.drawString(0.5 * inch, 0.3 * inch, footer_text)
        
        page_text = f"Page {doc.page}"
        canvas.drawRightString(doc.width + 0.5 * inch, 0.3 * inch, page_text)
        canvas.restoreState()

    def _pdf_header(self, elements, styles, title: str, subtitle: str, meta: list):
        c_name = self.company.name if self.company else self.platform_name
        c_address = getattr(self.company, 'address', '') if self.company else ''
        c_email = getattr(self.company, 'contact_email', '') if self.company else ''
        c_phone = getattr(self.company, 'contact_phone', '') if self.company else ''
        
        left_info = [f"<b>{c_name}</b>"]
        if c_address: left_info.append(c_address)
        if c_email: left_info.append(f"Email: {c_email}")
        if c_phone: left_info.append(f"Phone: {c_phone}")
        left_str = "<br/>".join(left_info)
        
        right_str = "<br/>".join(meta)
        
        col_w = (A4[0] - 1.0 * inch) / 2.0
        
        header_table = Table([
            [Paragraph(left_str, styles['MetaLeft']), Paragraph(right_str, styles['MetaRight'])]
        ], colWidths=[col_w, col_w])
        
        header_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 10),
            ('TOPPADDING', (0,0), (-1,-1), 0),
        ]))
        
        elements.append(header_table)
        elements.append(HRFlowable(width='100%', thickness=1.5, color=self._hex_color, spaceAfter=15, spaceBefore=0))
        
        # Report Title
        elements.append(Paragraph(title, styles['BrandTitle']))
        if subtitle:
            elements.append(Paragraph(subtitle, styles['SubTitle']))
        elements.append(Spacer(1, 0.15 * inch))

    def _pdf_section(self, elements, styles, title, data, col_widths=None, note=None):
        elements.append(Paragraph(title, styles['SectionHeading']))
        if not data or len(data) <= 1:
            elements.append(Spacer(1, 0.1 * inch))
            elements.append(Paragraph("<i>No data available for the selected filters.</i>", styles['Normal']))
            elements.append(Spacer(1, 0.2 * inch))
            return

        summary_data = None
        if data and len(data[-1]) == 1 and isinstance(data[-1][0], str) and data[-1][0].startswith('TOTAL_SUMMARY_BLOCK||'):
            summary_row = data.pop()
            summary_parts = summary_row[0].split('||')[1:]
            summary_data = []
            for part in summary_parts:
                if ':' in part:
                    k, v = part.split(':', 1)
                    summary_data.append([k, v])

        avail_width = A4[0] - 1.0 * inch
        if col_widths:
            total_ratio = sum(col_widths)
            col_widths = [(w / total_ratio) * avail_width for w in col_widths]
        else:
            col_widths = [avail_width / len(data[0])] * len(data[0])

        wrapped_data = []
        for row_idx, row in enumerate(data):
            wrapped_row = []
            for col_idx, cell in enumerate(row):
                cell_str = str(cell)
                
                header_text = str(data[0][col_idx]).lower()
                is_numeric = any(x in header_text for x in ['price', 'total', 'revenue', 'tax', 'discount', 'value', 'qty', 'amount'])
                is_status = 'status' in header_text
                
                style = styles['TableCellRight'] if is_numeric else styles['TableCell']
                
                if row_idx == 0:
                    cell_p = Paragraph(f'<b>{cell_str}</b>', style)
                else:
                    if is_status:
                        color = '#34495E'
                        if 'completed' in cell_str.lower() or 'received' in cell_str.lower(): color = '#27AE60'
                        elif 'cancelled' in cell_str.lower(): color = '#E74C3C'
                        elif 'pending' in cell_str.lower() or 'draft' in cell_str.lower(): color = '#F39C12'
                        cell_p = Paragraph(f'<b><font color="{color}">{cell_str}</font></b>', style)
                    else:
                        cell_p = Paragraph(cell_str, style)
                        
                wrapped_row.append(cell_p)
            wrapped_data.append(wrapped_row)
        
        table = Table(wrapped_data, colWidths=col_widths, repeatRows=1, splitByRow=True)
        table.setStyle(TableStyle([
            ('BACKGROUND',   (0, 0), (-1, 0), self._hex_color),
            ('TEXTCOLOR',    (0, 0), (-1, 0), colors.whitesmoke),
            ('FONTNAME',     (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('ALIGN',        (0, 0), (-1, 0), 'LEFT'),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
            ('TOPPADDING',   (0, 0), (-1, 0), 6),
            ('VALIGN',       (0, 0), (-1, -1), 'TOP'),
            ('GRID',         (0, 0), (-1, -1), 0.5, colors.HexColor('#E8D5B0')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8F9FA')]),
            ('TOPPADDING',   (0, 1), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 5),
        ]))
        elements.append(table)
        elements.append(Spacer(1, 0.15 * inch))
        
        if summary_data:
            sum_table_data = []
            for k, v in summary_data:
                sum_table_data.append([
                    Paragraph(f"{k}:", styles['SummaryKey']),
                    Paragraph(v, styles['SummaryValue'])
                ])
            sum_table = Table(sum_table_data, colWidths=[1.5*inch, 1.5*inch])
            sum_table.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#FDFEFE')),
                ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#D5D8DC')),
                ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#EAEDED')),
                ('TOPPADDING', (0,0), (-1,-1), 6),
                ('BOTTOMPADDING', (0,0), (-1,-1), 6),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ]))
            
            wrapper = Table([['', sum_table]], colWidths=[avail_width - 3.0*inch, 3.0*inch])
            wrapper.setStyle(TableStyle([
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
                ('LEFTPADDING', (0,0), (-1,-1), 0),
                ('RIGHTPADDING', (0,0), (-1,-1), 0),
                ('TOPPADDING', (0,0), (-1,-1), 0),
                ('BOTTOMPADDING', (0,0), (-1,-1), 0),
            ]))
            elements.append(wrapper)
            elements.append(Spacer(1, 0.2 * inch))

        if note:
            elements.append(Paragraph(note, styles['TableNote']))
            elements.append(Spacer(1, 0.2 * inch))

    def build_pdf(self, report, sections: list, buffer: io.BytesIO):
        doc = SimpleDocTemplate(
            buffer, pagesize=A4,
            topMargin=0.5 * inch, bottomMargin=0.8 * inch,
            leftMargin=0.5 * inch, rightMargin=0.5 * inch,
        )
        styles = self._get_pdf_styles()
        elements = []

        from django.utils import timezone as tz
        now_str = tz.now().strftime('%d %b %Y %H:%M')
        
        subtitle = ''
        if not self.company:
            subtitle = f'{self.platform_name} — Platform Administration Report'
        
        meta = [
            f'<b>Report Type:</b> {report.get_report_type_display()}',
            f'<b>Generated By:</b> {report.created_by.get_full_name() if report.created_by else "System"}',
            f'<b>Generated Date:</b> {now_str}',
            f'<b>Currency:</b> {self.currency_symbol}',
            f'<b>Period:</b> {self.fmt_date(report.period_start)} — {self.fmt_date(report.period_end)}',
        ]
        
        if report.filters:
            for k, v in report.filters.items():
                if v:
                    display_key = k.replace('_', ' ').title()
                    meta.append(f'<b>{display_key}:</b> {str(v)}')
                    
        self._pdf_header(
            elements, styles,
            title=report.name,
            subtitle=subtitle,
            meta=meta
        )

        for section in sections:
            self._pdf_section(
                elements, styles,
                title=section.get('title', ''),
                data=section.get('data', []),
                col_widths=section.get('col_widths'),
                note=section.get('note', '')
            )

        doc.build(elements, onFirstPage=self._create_footer, onLaterPages=self._create_footer)



    def build_excel(self, report, sheets: list, buffer: io.BytesIO):
        """
        Build a multi-sheet Excel report.

        sheets: list of dicts:
            {
              'title': str,       # Sheet tab name
              'data': list[list], # Rows (first row = header)
            }
        """
        wb = openpyxl.Workbook()
        wb.remove(wb.active)  # Remove default empty sheet

        header_fill   = PatternFill('solid', fgColor='1A1000')
        header_font   = Font(bold=True, color='FFF8DC', size=10)
        alt_fill      = PatternFill('solid', fgColor='FFFCF5')
        border_side   = Side(style='thin', color='E8D5B0')
        thin_border   = Border(left=border_side, right=border_side, top=border_side, bottom=border_side)
        title_font    = Font(bold=True, color='B87333', size=13)
        meta_font     = Font(color='6B5236', size=9)

        from django.utils import timezone as tz
        now_str = tz.now().strftime('%d %b %Y %H:%M')

        for sheet_def in sheets:
            ws = wb.create_sheet(title=str(sheet_def['title'])[:31])
            data = sheet_def.get('data', [])

            # Info rows
            ws.append([report.name])
            ws.cell(ws.max_row, 1).font = title_font
            ws.append([f'Period: {self.fmt_date(report.period_start)} — {self.fmt_date(report.period_end)}'])
            ws.cell(ws.max_row, 1).font = meta_font
            ws.append([f'Generated: {now_str} | {self.platform_name}'])
            ws.cell(ws.max_row, 1).font = meta_font
            ws.append([])  # spacer

            if not data or len(data) <= 1:
                ws.append(['No data available for the selected filters.'])
                continue
                
            summary_data = None
            if len(data[-1]) == 1 and isinstance(data[-1][0], str) and data[-1][0].startswith('TOTAL_SUMMARY_BLOCK||'):
                summary_row = data.pop()
                summary_parts = summary_row[0].split('||')[1:]
                summary_data = []
                for part in summary_parts:
                    if ':' in part:
                        summary_data.append(part.split(':', 1))

            # Header row
            ws.append(data[0])
            header_row_idx = ws.max_row
            for col_idx, _ in enumerate(data[0], start=1):
                cell = ws.cell(header_row_idx, col_idx)
                cell.fill   = header_fill
                cell.font   = header_font
                cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
                cell.border = thin_border

            # Data rows
            for row_idx, row in enumerate(data[1:], start=1):
                ws.append(row)
                actual_row = ws.max_row
                is_alt = (row_idx % 2 == 0)
                for col_idx, _ in enumerate(row, start=1):
                    cell = ws.cell(actual_row, col_idx)
                    if is_alt:
                        cell.fill = alt_fill
                    cell.border = thin_border
                    cell.alignment = Alignment(vertical='center', wrap_text=True)

            if summary_data:
                ws.append([]) # spacer
                summary_fill = PatternFill('solid', fgColor='FDFEFE')
                summary_font = Font(bold=True, color='2C3E50')
                for k, v in summary_data:
                    ws.append([k, v])
                    row_idx = ws.max_row
                    c1 = ws.cell(row_idx, 1)
                    c2 = ws.cell(row_idx, 2)
                    c1.font = summary_font; c2.font = summary_font
                    c1.fill = summary_fill; c2.fill = summary_fill
                    c1.border = thin_border; c2.border = thin_border

            # Auto-width
            for col_idx in range(1, len(data[0]) + 1):
                col_letter = get_column_letter(col_idx)
                max_len = 0
                for row in ws[col_letter]:
                    try:
                        val = str(row.value or '')
                        if len(val) > max_len:
                            max_len = len(val)
                    except Exception:
                        pass
                ws.column_dimensions[col_letter].width = min(max(max_len + 3, 12), 40)

            ws.row_dimensions[header_row_idx].height = 24

        wb.save(buffer)

    # ── CSV Engine ──────────────────────────────────────────────────────────

    def build_csv(self, report, rows: list, buffer: io.BytesIO):
        """
        Build a CSV report.

        rows: flat list of lists (first row = header).
        """
        str_buffer = io.StringIO()
        writer = csv_module.writer(str_buffer)

        # Meta comment rows
        from django.utils import timezone as tz
        writer.writerow(['# Report:', report.name])
        writer.writerow(['# Period:', f'{self.fmt_date(report.period_start)} — {self.fmt_date(report.period_end)}'])
        writer.writerow(['# Generated:', tz.now().strftime('%Y-%m-%d %H:%M')])
        writer.writerow([])

        for row in rows:
            if len(row) == 1 and isinstance(row[0], str) and row[0].startswith('TOTAL_SUMMARY_BLOCK||'):
                writer.writerow([])
                writer.writerow(['--- SUMMARY ---'])
                for part in row[0].split('||')[1:]:
                    if ':' in part:
                        writer.writerow(part.split(':', 1))
            else:
                writer.writerow([str(v) if v is not None else '' for v in row])

        str_buffer.seek(0)
        buffer.write(str_buffer.getvalue().encode('utf-8-sig'))  # BOM for Excel compatibility

    # ── Save utility ────────────────────────────────────────────────────────

    def save_report_file(self, report, generate_fn):
        """
        Call generate_fn(buffer) to fill a BytesIO buffer,
        then persist it to report.file field.
        """
        buffer = io.BytesIO()
        generate_fn(buffer)
        buffer.seek(0)
        filename = self.get_filename(report.id, report.format)
        report.file.save(filename, buffer, save=False)
