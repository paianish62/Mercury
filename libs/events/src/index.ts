export interface DomainEvent {
  type: string;
  id: string;
  ts: number;
  payload: Record<string, unknown>;
}

export interface OrderCreated extends DomainEvent {
  type: 'OrderCreated';
  payload: {
    orderId: string;
    userId: string;
    items: Array<{
      sku: string;
      quantity: number;
      price: number;
    }>;
    totalAmount: number;
  };
}

export interface InventoryReserved extends DomainEvent {
  type: 'InventoryReserved';
  payload: {
    orderId: string;
    reservations: Array<{
      sku: string;
      region: string;
      quantity: number;
    }>;
  };
}

export interface ReservationFailed extends DomainEvent {
  type: 'ReservationFailed';
  payload: {
    orderId: string;
    reason: string;
  };
}

export class EventCodec {
  static encode(event: DomainEvent): string {
    return JSON.stringify(event);
  }

  static decode<T extends DomainEvent>(data: string): T {
    return JSON.parse(data) as T;
  }
}

