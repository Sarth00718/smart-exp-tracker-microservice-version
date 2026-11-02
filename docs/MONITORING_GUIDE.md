# Observability & Monitoring Guide

## 1. Stack Components
- **Metrics Collection:** Prometheus scraping all microservices at 15-second intervals via `/health` and metric endpoints.
- **Visualization:** Grafana preconfigured with dashboard panels for request rates, latencies, memory footprint, and queue depth.
- **Structured Logging:** Structured JSON format containing `timestamp`, `level`, `service`, `message`, and `x-request-id`.

## 2. Accessing Local Monitoring
- **Prometheus Dashboard:** `http://localhost:9090`
- **Grafana Dashboard:** `http://localhost:3001` (Default credentials: `admin` / `admin`)

## 3. Recommended SLI / SLO Metrics

| Metric | Service-Level Indicator (SLI) | Service-Level Objective (SLO) | Alert Condition |
|---|---|---|---|
| **API Latency (Read)** | HTTP duration on `GET /api/analytics/dashboard` | 99% of requests < 300ms | p95 latency > 500ms for 5m |
| **API Latency (Write)** | HTTP duration on `POST /api/expenses` | 99% of requests < 200ms | p95 latency > 400ms for 5m |
| **API Availability** | Total successful responses (non-5xx) | 99.9% uptime | Error rate > 1% for 3m |
| **RabbitMQ Queue Depth**| Unacknowledged messages in `analytics_events_queue` | Queue depth < 500 messages | Depth > 1000 messages for 10m |
| **Database Pool Usage** | Active MongoDB connections vs pool limit | Utilization < 80% | Pool saturation > 85% for 5m |

