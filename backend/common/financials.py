from decimal import Decimal, ROUND_HALF_UP

def calculate_financials(subtotal, discount_pct, tax_pct):
    """
    Centralized financial calculator for the platform.
    Rounds final displayed values to 2 decimal places as requested.
    """
    subtotal = Decimal(str(subtotal or 0))
    discount_pct = Decimal(str(discount_pct or 0))
    tax_pct = Decimal(str(tax_pct or 0))

    # Internal calculations with full precision
    discount_amount = (subtotal * discount_pct) / Decimal('100')
    taxable_amount = subtotal - discount_amount
    tax_amount = (taxable_amount * tax_pct) / Decimal('100')
    grand_total = taxable_amount + tax_amount

    # Round only the final displayed values to 2 decimal places
    return {
        'subtotal': subtotal.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP),
        'discount_amount': discount_amount.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP),
        'taxable_amount': taxable_amount.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP),
        'tax_amount': tax_amount.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP),
        'grand_total': grand_total.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP),
    }

def is_legacy_calculation(subtotal, discount, tax, grand_total):
    """
    Returns True if this record was calculated using the old absolute logic:
    grand_total == subtotal + tax - discount
    """
    subtotal = Decimal(str(subtotal or 0))
    discount = Decimal(str(discount or 0))
    tax = Decimal(str(tax or 0))
    grand_total = Decimal(str(grand_total or 0))
    
    # Check if it perfectly matches the legacy absolute calculation
    legacy_total = subtotal + tax - discount
    
    # Quantize for safe comparison
    legacy_total = legacy_total.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    stored_total = grand_total.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    
    return stored_total == legacy_total
