/**
 * Redondea un importe a 2 decimales, mitad hacia arriba.
 *
 * El redondeo se hace sobre los dígitos decimales del número (4.725 -> 4.73) y no sobre su
 * valor binario, para obtener los mismos centavos que el sistema de facturación.
 */
export function roundMoney(amount: number): number {
  if (!Number.isFinite(amount)) return amount;

  const magnitude = Math.abs(amount);
  if (magnitude >= 1e21) return amount;
  if (magnitude < 1e-6) return 0;

  const [whole, fraction = ''] = String(magnitude).split('.');
  const digits = `${fraction}000`;
  let cents = BigInt(`${whole}${digits.slice(0, 2)}`);
  if (digits.charAt(2) >= '5') cents += 1n;

  const rounded = Number(cents) / 100;
  return amount < 0 ? -rounded : rounded;
}

/** Formatea un importe en dólares para reportes: 12.5 -> "$12.50". */
export function formatMoney(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
