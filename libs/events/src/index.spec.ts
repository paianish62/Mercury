import { describe, it, expect } from 'vitest';
import { EventCodec, OrderCreated } from './index';

describe('EventCodec', () => {
  it('should encode and decode events', () => {
    const event: OrderCreated = {
      type: 'OrderCreated',
      id: 'test-id',
      ts: 1234567890,
      payload: {
        orderId: 'order-123',
        userId: 'user-456',
        items: [{ sku: 'SKU1', quantity: 2, price: 10.5 }],
        totalAmount: 21.0,
      },
    };

    const encoded = EventCodec.encode(event);
    const decoded = EventCodec.decode<OrderCreated>(encoded);

    expect(decoded.type).toBe('OrderCreated');
    expect(decoded.id).toBe('test-id');
    expect(decoded.ts).toBe(1234567890);
    expect(decoded.payload.orderId).toBe('order-123');
  });
});

