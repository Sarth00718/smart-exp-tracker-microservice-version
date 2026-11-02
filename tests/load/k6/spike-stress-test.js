import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 1000 },   // Ramp up to 1,000 VUs
    { duration: '5m', target: 5000 },   // Stress ramp to 5,000 VUs
    { duration: '3m', target: 10000 },  // Peak load at 10,000 VUs
    { duration: '2m', target: 0 }       // Cool down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1200'],
    http_req_failed: ['rate<0.02']
  }
};

const BASE_URL = __ENV.GATEWAY_URL || 'http://localhost:5000/api';

export default function () {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${__ENV.TEST_JWT_TOKEN || 'test-jwt'}`
    }
  };

  const res = http.get(`${BASE_URL}/analytics/dashboard`, params);
  check(res, {
    'status is 200': (r) => r.status === 200
  });

  sleep(1);
}

