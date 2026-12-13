import { describe, expect, it } from 'vitest';

import {
  buildTrackingCode,
  computeCheckDigit,
  isValidTrackingCode,
  parseTrackingCode,
} from '../src/domain/tracking-code.js';

// Fecha fija usada en la mayoría de los casos: 2025-01-01 UTC
const DATE_250101 = new Date('2025-01-01T00:00:00Z');

// ─── computeCheckDigit ────────────────────────────────────────────────────────

describe('computeCheckDigit', () => {
  it('devuelve un dígito numérico ordinario', () => {
    // 250101000001: sum=52, 52%11=8, result=3
    expect(computeCheckDigit('250101000001')).toBe('3');
  });

  /**
   * Dígito '0': result === 11, es decir sum % 11 === 0.
   * Cadena: '250101000008'
   *   pos 11: 8×2=16, pos 5: 1×2=2, pos 3: 1×4=4, pos 1: 5×6=30, pos 0: 2×7=14
   *   suma = 66, 66%11 = 0, result = 11 → '0'
   */
  it("devuelve '0' cuando el resultado del módulo 11 es 11", () => {
    expect(computeCheckDigit('250101000008')).toBe('0');
  });

  /**
   * Dígito 'K': result === 10, es decir sum % 11 === 1.
   * Cadena: '250101000003'
   *   pos 11: 3×2=6, pos 5: 1×2=2, pos 3: 1×4=4, pos 1: 5×6=30, pos 0: 2×7=14
   *   suma = 56, 56%11 = 1, result = 10 → 'K'
   */
  it("devuelve 'K' cuando el resultado del módulo 11 es 10", () => {
    expect(computeCheckDigit('250101000003')).toBe('K');
  });
});

// ─── buildTrackingCode ────────────────────────────────────────────────────────

describe('buildTrackingCode', () => {
  it('produce el formato CE-AAMMDD-NNNNNN-D', () => {
    const code = buildTrackingCode(DATE_250101, 1);
    expect(code).toMatch(/^CE-\d{6}-\d{6}-[0-9K]$/);
  });

  it('usa la fecha UTC y rellena la secuencia con ceros', () => {
    const code = buildTrackingCode(DATE_250101, 1);
    expect(code.startsWith('CE-250101-000001-')).toBe(true);
  });

  it("genera el código correcto cuando el dígito verificador es '0'", () => {
    // sequence 8 con fecha 250101 → dígito '0' (verificado a mano arriba)
    expect(buildTrackingCode(DATE_250101, 8)).toBe('CE-250101-000008-0');
  });

  it("genera el código correcto cuando el dígito verificador es 'K'", () => {
    // sequence 3 con fecha 250101 → dígito 'K' (verificado a mano arriba)
    expect(buildTrackingCode(DATE_250101, 3)).toBe('CE-250101-000003-K');
  });

  it('lanza RangeError con secuencia 0', () => {
    expect(() => buildTrackingCode(DATE_250101, 0)).toThrow(RangeError);
  });

  it('lanza RangeError con secuencia 1 000 000', () => {
    expect(() => buildTrackingCode(DATE_250101, 1_000_000)).toThrow(RangeError);
  });

  it('lanza RangeError con secuencia negativa', () => {
    expect(() => buildTrackingCode(DATE_250101, -1)).toThrow(RangeError);
  });

  it('lanza RangeError con secuencia no entera', () => {
    expect(() => buildTrackingCode(DATE_250101, 1.5)).toThrow(RangeError);
  });

  it('acepta los extremos del rango válido (1 y 999 999)', () => {
    expect(() => buildTrackingCode(DATE_250101, 1)).not.toThrow();
    expect(() => buildTrackingCode(DATE_250101, 999_999)).not.toThrow();
  });
});

// ─── isValidTrackingCode ──────────────────────────────────────────────────────

describe('isValidTrackingCode', () => {
  it('devuelve true para un código bien formado y con dígito correcto', () => {
    expect(isValidTrackingCode('CE-250101-000001-3')).toBe(true);
  });

  it("devuelve true para un código con dígito '0'", () => {
    expect(isValidTrackingCode('CE-250101-000008-0')).toBe(true);
  });

  it("devuelve true para un código con dígito 'K'", () => {
    expect(isValidTrackingCode('CE-250101-000003-K')).toBe(true);
  });

  it('devuelve false cuando el dígito verificador está alterado', () => {
    // El dígito correcto es '3'; lo cambiamos a '5'
    expect(isValidTrackingCode('CE-250101-000001-5')).toBe(false);
  });

  it('devuelve false para una cadena sin el prefijo CE-', () => {
    expect(isValidTrackingCode('XX-250101-000001-3')).toBe(false);
  });

  it('devuelve false para una cadena vacía', () => {
    expect(isValidTrackingCode('')).toBe(false);
  });

  it('devuelve false si la parte de fecha tiene menos de seis dígitos', () => {
    expect(isValidTrackingCode('CE-25010-000001-3')).toBe(false);
  });

  it('devuelve false si la parte de secuencia tiene menos de seis dígitos', () => {
    expect(isValidTrackingCode('CE-250101-00001-3')).toBe(false);
  });
});

// ─── parseTrackingCode ───────────────────────────────────────────────────────

describe('parseTrackingCode', () => {
  it('devuelve datePart y sequence para un código válido', () => {
    expect(parseTrackingCode('CE-250101-000001-3')).toEqual({
      datePart: '250101',
      sequence: 1,
    });
  });

  it('devuelve la secuencia como número sin ceros de relleno', () => {
    // Verificamos el número; el dígito correcto lo comprobamos implícitamente
    // porque parseTrackingCode llama a isValidTrackingCode internamente.
    // Construimos el código correcto con buildTrackingCode y lo parseamos.
    const built = buildTrackingCode(DATE_250101, 42);
    expect(isValidTrackingCode(built)).toBe(true);
    const parsed = parseTrackingCode(built);
    expect(parsed?.sequence).toBe(42);
    expect(parsed?.datePart).toBe('250101');
  });

  it("parsea correctamente un código con dígito '0'", () => {
    expect(parseTrackingCode('CE-250101-000008-0')).toEqual({
      datePart: '250101',
      sequence: 8,
    });
  });

  it("parsea correctamente un código con dígito 'K'", () => {
    expect(parseTrackingCode('CE-250101-000003-K')).toEqual({
      datePart: '250101',
      sequence: 3,
    });
  });

  it('devuelve null para un código con dígito verificador alterado', () => {
    // Dígito correcto para 000001 es '3'; usamos '7'
    expect(parseTrackingCode('CE-250101-000001-7')).toBeNull();
  });

  it('devuelve null para una cadena con formato incorrecto', () => {
    expect(parseTrackingCode('no-es-un-codigo')).toBeNull();
  });
});

// ─── Ida y vuelta: build → parse → build ─────────────────────────────────────

describe('ida y vuelta build / parse', () => {
  it('parse(build(date, seq)) devuelve los mismos valores de entrada', () => {
    const date = new Date('2024-06-15T12:00:00Z');
    const sequence = 42_000;
    const code = buildTrackingCode(date, sequence);
    const parsed = parseTrackingCode(code);

    expect(parsed).not.toBeNull();
    expect(parsed?.datePart).toBe('240615');
    expect(parsed?.sequence).toBe(sequence);
  });

  it('el código reconstruido desde parse coincide con el original', () => {
    const original = buildTrackingCode(DATE_250101, 500);
    const parsed = parseTrackingCode(original);
    const rebuilt = buildTrackingCode(
      new Date(`20${parsed!.datePart.slice(0, 2)}-${parsed!.datePart.slice(2, 4)}-${parsed!.datePart.slice(4, 6)}T00:00:00Z`),
      parsed!.sequence,
    );
    expect(rebuilt).toBe(original);
  });
});
