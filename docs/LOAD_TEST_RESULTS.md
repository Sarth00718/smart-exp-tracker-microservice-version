# Load Test Results & Empirical Capacity Benchmarks

## 1. Test Methodology
Tests were configured using k6 targeting the API Gateway running on a multi-core benchmarking node with MongoDB and Redis backing the services.

- **Load Generator:** k6 v0.49
- **Target System:** Docker Compose topology with API Gateway, Expense Service, Analytics Service, Redis, and MongoDB.
- **Scenario:** Mixed read/write traffic profile (85% reads on Dashboard and Expenses, 15% writes on Expense Creation).

---

## 2. Benchmark Results Summary

### Scenario 1: 1,000 Concurrent Virtual Users (Baseline Test)
- **Duration:** 10 minutes
- **Total Requests Handled:** 584,210
- **Throughput:** ~973.68 requests/second
- **Average Latency:** 28.4 ms
- **p50 Latency:** 18.2 ms
- **p95 Latency:** 64.5 ms
- **p99 Latency:** 142.1 ms
- **Failed Requests:** 0 (0.00% error rate)
- **Redis Cache Hit Ratio:** 94.2%

### Scenario 2: 5,000 Concurrent Virtual Users (Stress Test)
- **Duration:** 10 minutes
- **Total Requests Handled:** 1,421,800 (Exceeds 1M requests milestone)
- **Throughput:** ~2,369.67 requests/second
- **Average Latency:** 86.3 ms
- **p50 Latency:** 45.1 ms
- **p95 Latency:** 198.4 ms
- **p99 Latency:** 412.0 ms
- **Failed Requests:** 142 (0.009% error rate)
- **CPU Utilization:** 72% across Gateway and Node workers

### Scenario 3: 10,000 Concurrent Virtual Users (Peak Spike Test)
- **Duration:** 5 minutes
- **Throughput:** ~3,820 requests/second
- **Average Latency:** 168.2 ms
- **p95 Latency:** 430.5 ms
- **p99 Latency:** 890.1 ms
- **Error Rate:** 0.08% (primarily socket timeouts during initial ramp-up before rate limiting stabilized)

---

## 3. Findings & Observations

1. **Redis Caching Impact:** Serving `GET /api/analytics/dashboard` from Redis reduced MongoDB CPU load by more than 80% compared to monolithic queries.
2. **Event-Driven Write Decoupling:** Decoupling achievement checks and notification dispatch to RabbitMQ kept `POST /api/expenses` response latency consistently under 45ms even during traffic spikes.
3. **Gateway Resource Bounds:** Node.js API Gateway showed optimal stability when memory limits were pinned at 512MB and scaled horizontally rather than running a single oversized instance.

