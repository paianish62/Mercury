import http from 'k6/http';
import { check, sleep } from 'k6';
import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.2.0/index.js';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.05'],
  },
};

const API_URL = __ENV.API_URL || 'https://your-api-url.execute-api.us-west-2.amazonaws.com/prod';

export default function () {
  const idempotencyKey = uuidv4();
  const orderPayload = {
    userId: `user-${uuidv4()}`,
    items: [
      { sku: 'SKU-001', quantity: 2, price: 29.99 },
      { sku: 'SKU-002', quantity: 1, price: 15.99 },
    ],
  };

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'X-Idempotency-Key': idempotencyKey,
    },
  };

  const res = http.post(`${API_URL}/orders`, JSON.stringify(orderPayload), params);

  check(res, {
    'order created': (r) => r.status === 201 || r.status === 200,
    'response time OK': (r) => r.timings.duration < 500,
  });

  if (res.status === 201) {
    console.log(`Order created: ${JSON.parse(res.body).orderId}`);
  }

  sleep(1);
}

export function handleSummary(data) {
  return {
    'load-test-results.json': JSON.stringify(data),
  };
}

