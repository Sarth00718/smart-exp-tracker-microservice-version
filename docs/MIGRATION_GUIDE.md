# Migration & Cutover Runbook

## 1. Zero-Downtime Migration Steps

```mermaid
sequenceDiagram
    participant DNS as Route 53 / Cloudflare DNS
    participant Monolith as Monolithic Server (:5000)
    participant Gateway as API Gateway (:5000)
    participant Microservices as Microservices Cluster

    Note over DNS,Monolith: Step 1: Pre-Migration State
    DNS->>Monolith: 100% of user traffic

    Note over DNS,Gateway: Step 2: Parallel Verification
    Gateway->>Microservices: Validate health probes and read endpoints

    Note over DNS,Gateway: Step 3: Canary Cutover (10% Traffic)
    DNS->>Gateway: 10% traffic
    DNS->>Monolith: 90% traffic

    Note over DNS,Gateway: Step 4: Full Cutover (100% Traffic)
    DNS->>Gateway: 100% traffic
    Monolith-->>Monolith: Scale down to 0
```

## 2. Step-by-Step Cutover Checklist

1. **Database Snapshot:** Create a full snapshot of the existing MongoDB database.
2. **Launch Infrastructure:** Deploy MongoDB Atlas, Redis, and RabbitMQ clusters.
3. **Seed Initial Collections:** Run initial migration scripts to ensure indexes are built before routing production traffic.
4. **Deploy Microservices Stack:** Bring up all 11 microservices and the API Gateway.
5. **Verify API Gateway Health:** Probe `GET /health` on the API Gateway to confirm all 11 services report `healthy`.
6. **Deploy Frontend:** Configure `VITE_API_URL` to point to the API Gateway domain and deploy the React Vite SPA.
7. **Switch DNS / Load Balancer:** Shift traffic gradually to the new API Gateway.
8. **Monitor Metrics:** Observe latency percentiles, error rates, and queue depth in Prometheus and Grafana.

