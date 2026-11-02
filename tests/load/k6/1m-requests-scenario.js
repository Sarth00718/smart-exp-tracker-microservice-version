import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Custom metrics
export const errorRate = new Rate('errors');
export const requestCount = new Counter('total_http_requests');
export const dashboardLatency = new Trend('dashboard_latency_ms');

export const options = {
  scenarios: {
    // 1 Million Total Requests execution scenario
    one_million_requests: {
      executor: 'shared-iterations',
      vus: 1000,
      iterations: 1000000,
      maxDuration: '30m'
    }
  },
  thresholds: {
    http_req_duration: ['p(95)<300', 'p(99)<800'],
    errors: ['rate<0.01']
  }
};

const BASE_URL = __ENV.GATEWAY_URL || 'http://localhost:5000/api';

export default function () {
  // Test authentication token simulation
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${__ENV.TEST_JWT_TOKEN || 'test-token'}`
    }
  };

  // 1. Fetch Dashboard Analytics
  const start = Date.now();
  const dashRes = http.get(`${BASE_URL}/analytics/dashboard`, params);
  dashboardLatency.add(Date.now() - start);
  requestCount.add(1);

  const dashSuccess = check(dashRes, {
    'dashboard status 200': (r) => r.status === 200,
    'dashboard response contains netBalance': (r) => r.body && r.body.includes('netBalance')
  });
  errorRate.add(!dashSuccess);

  // 2. Fetch Expenses list
  const expRes = http.get(`${BASE_URL}/expenses?limit=20`, params);
  requestCount.add(1);
  check(expRes, {
    'expenses status 200': (r) => r.status === 200
  });

  // 3. Create Expense (10% write distribution)
  if (Math.random() < 0.1) {
    const payload = JSON.stringify({
      category: 'Food',
      amount: Math.floor(Math.random() * 100) + 10,
      date: new Date().toISOString(),
      description: 'k6 load test automated transaction'
    });

    const createRes = http.post(`${BASE_URL}/expenses`, payload, params);
    requestCount.add(1);
    check(createRes, {
      'create expense status 201': (r) => r.status === 201
    });
  }

  sleep(0.05); // Tiny throttle to allow sustained concurrency
}

