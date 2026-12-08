export const ZONES = ['LOCAL', 'NACIONAL', 'REGIONAL'] as const;
export type Zone = (typeof ZONES)[number];

export const CUSTOMER_TIERS = ['STANDARD', 'CORPORATE'] as const;
export type CustomerTier = (typeof CUSTOMER_TIERS)[number];

export const ORDER_STATUSES = [
  'CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  id: string;
  trackingCode: string;
  customerId: string;
  customerTier: CustomerTier;
  recipientName: string;
  destinationCity: string;
  zone: Zone;
  weightKg: number;
  declaredValue: number;
  express: boolean;
  fragile: boolean;
  shippingCost: number;
  status: OrderStatus;
  /** Fecha de creación en ISO 8601 (UTC). */
  createdAt: string;
}

export interface CreateOrderInput {
  customerId: string;
  customerTier: CustomerTier;
  recipientName: string;
  destinationCity: string;
  zone: Zone;
  weightKg: number;
  declaredValue: number;
  express: boolean;
  fragile: boolean;
}
