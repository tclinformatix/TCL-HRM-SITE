export function formatTaxCurrency(amount) {
  if (amount === null || amount === undefined || amount === '') return '0.00';
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : Number(amount);
  if (!Number.isFinite(numAmount)) return '0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
}

/**
 * Parses backend Python Decimal/dict list embedded in progressive tax line item descriptions.
 */
export function parseProgressiveTaxBreakdown(description) {
  try {
    if (!description || typeof description !== 'string') return null;
    const lines = description.split('\n');
    const breakdownLine = lines.find((line) => line.includes('Total breakdown :'));
    if (!breakdownLine) return null;

    const jsonPart = breakdownLine.split('Total breakdown : ')[1];
    if (!jsonPart) return null;

    const cleanJsonString = jsonPart
      .replace(/Decimal\('([^']+)'\)/g, '"$1"')
      .replace(/'/g, '"');

    const parsed = JSON.parse(cleanJsonString);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
