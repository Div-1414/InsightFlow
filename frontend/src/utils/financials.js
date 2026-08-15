export function calculateFinancials(subtotal, discountPct, taxPct) {
  const subtotalNum = parseFloat(subtotal) || 0;
  const discountNum = parseFloat(discountPct) || 0;
  const taxNum = parseFloat(taxPct) || 0;

  // Internal calculations with full precision
  const discountAmount = (subtotalNum * discountNum) / 100;
  const taxableAmount = subtotalNum - discountAmount;
  const taxAmount = (taxableAmount * taxNum) / 100;
  const grandTotal = taxableAmount + taxAmount;

  // Round only the final displayed values to 2 decimal places
  return {
    subtotal: parseFloat(subtotalNum.toFixed(2)),
    discountAmount: parseFloat(discountAmount.toFixed(2)),
    taxableAmount: parseFloat(taxableAmount.toFixed(2)),
    taxAmount: parseFloat(taxAmount.toFixed(2)),
    grandTotal: parseFloat(grandTotal.toFixed(2)),
  };
}

export function isLegacyCalculation(subtotal, discount, tax, grandTotal) {
  const subtotalNum = parseFloat(subtotal) || 0;
  const discountNum = parseFloat(discount) || 0;
  const taxNum = parseFloat(tax) || 0;
  const grandTotalNum = parseFloat(grandTotal) || 0;

  // Check if it perfectly matches the legacy absolute calculation
  const legacyTotal = subtotalNum + taxNum - discountNum;

  // Use a tiny epsilon for safe float comparison
  return Math.abs(grandTotalNum - legacyTotal) < 0.01;
}
