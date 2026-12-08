/**
 * Códigos de seguimiento de Colibrí Express.
 *
 * Formato: CE-AAMMDD-NNNNNN-D
 *   - AAMMDD: fecha de creación (UTC)
 *   - NNNNNN: secuencia del pedido, rellenada con ceros
 *   - D: dígito verificador (módulo 11; 'K' cuando el resultado es 10)
 */

const TRACKING_CODE_PATTERN = /^CE-(\d{6})-(\d{6})-([0-9K])$/;
const MAX_SEQUENCE = 999_999;

export function computeCheckDigit(digits: string): string {
  let sum = 0;
  let weight = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += Number(digits[i]) * weight;
    weight = weight === 7 ? 2 : weight + 1;
  }
  const result = 11 - (sum % 11);
  if (result === 11) return '0';
  if (result === 10) return 'K';
  return String(result);
}

export function buildTrackingCode(date: Date, sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > MAX_SEQUENCE) {
    throw new RangeError(`Secuencia fuera de rango: ${sequence}`);
  }
  const yy = String(date.getUTCFullYear() % 100).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const datePart = `${yy}${mm}${dd}`;
  const sequencePart = String(sequence).padStart(6, '0');
  const checkDigit = computeCheckDigit(datePart + sequencePart);
  return `CE-${datePart}-${sequencePart}-${checkDigit}`;
}

export function isValidTrackingCode(code: string): boolean {
  const match = TRACKING_CODE_PATTERN.exec(code);
  if (!match) return false;
  const [, datePart, sequencePart, checkDigit] = match;
  return computeCheckDigit(`${datePart}${sequencePart}`) === checkDigit;
}

export function parseTrackingCode(code: string): { datePart: string; sequence: number } | null {
  if (!isValidTrackingCode(code)) return null;
  const match = TRACKING_CODE_PATTERN.exec(code);
  if (!match) return null;
  return { datePart: match[1] as string, sequence: Number(match[2]) };
}
