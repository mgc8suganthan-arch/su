export function formatInr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '₹—';
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function calcSavingsPercent(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}
