import { CUSTOMER_TIERS, ZONES } from './order.js';
import type { CreateOrderInput, CustomerTier, Zone } from './order.js';

export interface ValidationError {
  field: string;
  message: string;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: ValidationError[] };

const CUSTOMER_ID_PATTERN = /^C-\d{4}$/;
const MAX_WEIGHT_KG = 70;
const MAX_DECLARED_VALUE = 5000;
const MAX_NAME_LENGTH = 80;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isZone(value: unknown): value is Zone {
  return typeof value === 'string' && (ZONES as readonly string[]).includes(value);
}

function isCustomerTier(value: unknown): value is CustomerTier {
  return typeof value === 'string' && (CUSTOMER_TIERS as readonly string[]).includes(value);
}

export interface QuoteRequest {
  weightKg: number;
  zone: Zone;
  declaredValue: number;
  express: boolean;
  fragile: boolean;
  customerTier: CustomerTier;
}

function validateShipment(body: Record<string, unknown>, errors: ValidationError[]): QuoteRequest {
  const { weightKg, zone, declaredValue, express, fragile, customerTier } = body;

  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg) || weightKg <= 0) {
    errors.push({ field: 'weightKg', message: 'El peso debe ser un número mayor que 0.' });
  } else if (weightKg > MAX_WEIGHT_KG) {
    errors.push({ field: 'weightKg', message: `El peso máximo por paquete es ${MAX_WEIGHT_KG} kg.` });
  }

  if (!isZone(zone)) {
    errors.push({ field: 'zone', message: `La zona debe ser una de: ${ZONES.join(', ')}.` });
  }

  if (declaredValue !== undefined) {
    if (typeof declaredValue !== 'number' || !Number.isFinite(declaredValue) || declaredValue < 0) {
      errors.push({ field: 'declaredValue', message: 'El valor declarado no puede ser negativo.' });
    } else if (declaredValue > MAX_DECLARED_VALUE) {
      errors.push({
        field: 'declaredValue',
        message: `El valor declarado máximo es ${MAX_DECLARED_VALUE}.`,
      });
    }
  }

  if (express !== undefined && typeof express !== 'boolean') {
    errors.push({ field: 'express', message: 'express debe ser true o false.' });
  }

  if (fragile !== undefined && typeof fragile !== 'boolean') {
    errors.push({ field: 'fragile', message: 'fragile debe ser true o false.' });
  }

  if (customerTier !== undefined && !isCustomerTier(customerTier)) {
    errors.push({
      field: 'customerTier',
      message: `El tipo de cliente debe ser uno de: ${CUSTOMER_TIERS.join(', ')}.`,
    });
  }

  return {
    weightKg: weightKg as number,
    zone: zone as Zone,
    declaredValue: (declaredValue as number | undefined) ?? 0,
    express: (express as boolean | undefined) ?? false,
    fragile: (fragile as boolean | undefined) ?? false,
    customerTier: (customerTier as CustomerTier | undefined) ?? 'STANDARD',
  };
}

export function validateQuoteRequest(body: unknown): ValidationResult<QuoteRequest> {
  if (!isRecord(body)) {
    return { ok: false, errors: [{ field: 'body', message: 'Se esperaba un objeto JSON.' }] };
  }
  const errors: ValidationError[] = [];
  const value = validateShipment(body, errors);
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value };
}

export function validateCreateOrder(body: unknown): ValidationResult<CreateOrderInput> {
  if (!isRecord(body)) {
    return { ok: false, errors: [{ field: 'body', message: 'Se esperaba un objeto JSON.' }] };
  }
  const errors: ValidationError[] = [];
  const { customerId, recipientName, destinationCity } = body;

  if (typeof customerId !== 'string' || !CUSTOMER_ID_PATTERN.test(customerId)) {
    errors.push({ field: 'customerId', message: 'El cliente debe tener el formato C-0000.' });
  }

  if (typeof recipientName !== 'string' || recipientName.trim().length === 0) {
    errors.push({ field: 'recipientName', message: 'El nombre del destinatario es obligatorio.' });
  } else if (recipientName.length > MAX_NAME_LENGTH) {
    errors.push({
      field: 'recipientName',
      message: `El nombre del destinatario no puede superar ${MAX_NAME_LENGTH} caracteres.`,
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    errors.push({ field: 'destinationCity', message: 'La ciudad de destino es obligatoria.' });
  }

  const shipment = validateShipment(body, errors);

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      customerId: customerId as string,
      recipientName: (recipientName as string).trim(),
      destinationCity: (destinationCity as string).trim(),
      ...shipment,
    },
  };
}
