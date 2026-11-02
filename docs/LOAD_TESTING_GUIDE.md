# Performance & k6 Load Testing Guide

## 1. Overview
The load testing suite located in `tests/load/k6/` validates throughput, latency percentiles, error rates, and failure recovery under various traffic profiles.

## 2. Test Execution Commands

Install k6:
- Windows: `choco install k6` or `winget install k6`
- macOS: `brew install k6`
- Linux: `sudo apt install k6`

### Running the 1 Million Requests Milestone Test
```bash
k6 run -e GATEWAY_URL=http://localhost:5000/api tests/load/k6/1m-requests-scenario.js
```

### Running the Stress and Spike Test (Up to 10,000 VUs)
```bash
k6 run -e GATEWAY_URL=http://localhost:5000/api tests/load/k6/spike-stress-test.js
```

## 3. Key Metrics Tracked
- **RPS (Requests Per Second):** Real-time throughput processed by the gateway and backend pods.
- **Latency Distribution:** p50, p90, p95, and p99 latency values.
- **Error Percentage:** HTTP 5xx responses and connection timeouts. Target is < 0.1% under normal load.
- **Cache Hit Ratio:** Percentage of read requests resolved directly from Redis without hitting MongoDB.

