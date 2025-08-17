import { User } from './user.entity';

/**
 * Represents the status of an Order.
 * This enum should be kept in sync with the OrderStatus enum in Order.proto.
 */
export enum OrderStatus {
  PENDING = 'PENDING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

export class Order {
  orderId: string;
  user: User; // Nested entity
  status: OrderStatus; // Enum
  createdAt: number;
}