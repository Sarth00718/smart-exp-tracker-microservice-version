# Scalability Analysis & 1M Request Capacity Planning

## 1. Disambiguating the "1 Million Requests" Benchmark

A common pitfall in system design is treating "1 million requests" as a monolithic metric. The architectural demands of handling one million requests differ drastically depending on the time window:

```mermaid
xychart-beta
    title "Throughput Comparison by Traffic Tier (Requests per Second)"
    x-axis ["1M / Day (Avg)", "1M / Day (Peak)", "1M / Hour (Avg)", "1M / Hour (Peak)", "1M / Sec"]
    y-axis "Requests per Second (log scale)" 1 --> 1000000
    bar [12, 50, 278, 1200, 1000000]
```

| Metric Tier | Time Window | Average RPS | Peak RPS (Assumed 4x Factor) | Daily Request Volume |
|---|---|---|---|---|
| **Tier 1: 1M Total Requests** | Cumulative lifecycle | N/A | Variable (10 - 100 RPS) | Total dataset size milestone |
| **Tier 2: 1M Requests / Day** | 24 Hours (86,400s) | **11.57 RPS** | **~46 - 60 RPS** | 1,000,000 req/day |
| **Tier 3: 1M Requests / Hour** | 1 Hour (3,600s) | **277.78 RPS** | **~1,100 - 1,400 RPS** | 24,000,000 req/day |
| **Tier 4: 1M Requests / Second** | 1 Second (1s) | **1,000,000 RPS** | **~2,500,000 RPS** | 86.4 Billion req/day |

---

## 2. Deep Dive: Architectural Requirements by Tier

### Tier 1: 1 Million Total Requests (Milestone Capacity)
- **Nature:** Cumulative load. A standard monolith or small microservice deployment handles this easily over days or weeks.
- **Key Challenges:** Data growth in MongoDB, index fragmentation, table scans on unindexed fields (`description`, `tags`, `date`).
- **Required Controls:** Compound indexes on `{ userId: 1, date: -1 }`, TTL indexes for chat logs and transient sessions, pagination limits (max 50 records per page).

### Tier 2: 1 Million Requests Per Day (~12 to 50 RPS)
- **Profile:** Typical commercial SaaS application with 20,000 to 50,000 daily active users.
- **Node.js Capacity:** A single core of Node.js easily handles 300 to 600 basic JSON requests/sec. Therefore, 2 to 3 replicas of the API Gateway and transactional services provide comfortable headroom and redundancy.
- **Database:** MongoDB Atlas M10 or M20 cluster (2 vCPU, 4GB RAM) with connection pooling (`maxPoolSize: 20`).
- **Caching:** Single Redis instance (e.g., AWS ElastiCache `cache.t4g.micro` or `cache.t4g.small`) caching user profiles and dashboard aggregates.
- **Estimated Monthly Cloud Cost:** \$150 to \$350 USD (EKS 2x `t3.medium` nodes, Atlas M10, ElastiCache t4g.small).

### Tier 3: 1 Million Requests Per Hour (~280 to 1,400 RPS)
- **Profile:** High-traffic consumer fintech application with 500,000+ daily active users.
- **Service Scalability:**
  - API Gateway: 4 to 8 replicas behind an AWS Application Load Balancer (ALB).
  - Expense & Income Services: 4 to 6 replicas with Horizontal Pod Autoscaler (HPA) targeting 65% CPU.
  - Analytics Service: Relies heavily on Redis cache-aside (95%+ cache hit target) to avoid touching MongoDB for repeat dashboard reads.
  - Receipt / OCR Service: Completely decoupled via RabbitMQ background queues with autoscaling worker pods; incoming uploads return `202 Accepted` immediately.
- **Database:** MongoDB Atlas M30 or M40 (4 to 8 vCPUs, 16GB RAM) with dedicated read replicas for analytics queries.
- **Broker:** Clustered RabbitMQ (3-node quorum queues) or Kafka.
- **Estimated Monthly Cloud Cost:** \$1,200 to \$2,800 USD (EKS 4-8x `c6g.xlarge` nodes, Atlas M30, clustered Redis `cache.m6g.large`).

### Tier 4: 1 Million Requests Per Second (Hyper-Scale Global Tier)
- **Profile:** Global financial platforms (comparable to UPI, Visa, or Alipay peak events). 
- **Important Note:** A monolithic Express/Mongoose architecture cannot reach 1M RPS without fundamental distributed systems redesign across networking, compute, and persistence layers.
- **Required Architecture for 1M RPS:**
  1. **Edge Caching & Cloudflare Workers:** Terminating SSL and serving 80% of read traffic (static assets, public configs, cached read models) directly from CDN edge points of presence.
  2. **Compute Fleet:** Hundreds of Kubernetes pods across multiple AWS availability zones and regions:
     - Assuming an optimized Node.js or Go microservice handles 2,500 RPS per container, 1,000,000 RPS requires **400 to 600 active pod replicas**.
     - AWS EKS cluster running on 40 to 80 `c6i.8xlarge` or `c7g.8xlarge` instances.
  3. **Data Layer Partitioning (Sharding):**
     - A single MongoDB primary node cannot sustain 200,000 write ops/sec.
     - Required: MongoDB Sharded Cluster with hashed shard keys on `userId`, distributing tenant data across 16 to 32 independent shards.
  4. **Distributed In-Memory Fabric:**
     - Clustered Redis (AWS ElastiCache Redis Cluster with 16+ shards and read replicas) capable of delivering sub-millisecond responses for session validation and cached balances.
  5. **Streaming Backbone:**
     - Apache Kafka with 64+ partitions per topic, handling partitioned ingestion pipelines without message loss.
- **Estimated Monthly Cloud Cost:** \$45,000 to \$120,000+ USD.

---

## 3. Bottleneck Analysis & Defense Strategies

| Component | Potential Bottleneck | Mitigation Strategy |
|---|---|---|
| **API Gateway** | Event-loop saturation from JSON parsing and auth checks | Keep gateway stateless. Verify JWT locally using public keys / shared secrets without database lookups. Use stream forwarding. |
| **Analytics** | Heavy aggregations blocking database primary | CQRS read model in Analytics DB. Update summary counters asynchronously on transaction events. Serve reads directly from Redis with 60-second TTL. |
| **Receipt OCR** | Tesseract.js CPU starvation | Isolate into a dedicated worker pool. Accept image upload, push task to RabbitMQ, return ticket ID, process OCR in background, notify frontend via WebSocket/polling. |
| **AI Assistant** | Groq API rate limits and network latency (500ms - 3s) | Enforce concurrency semaphores, circuit breakers with 3s timeout, and rule-based local NLP fallback if Groq is unavailable. |
| **Database Connections** | Connection starvation under sudden pod scale-out | Strict connection pool bounds (`maxPoolSize: 20` per pod). Deploy MongoDB Atlas with replica sets and connection pooling proxies. |

---

## 4. Scalability Target for this Migration

The architecture implemented in `smart-expense-tracker-microservices` is engineered and verified for:
1. **Tier 2 (1M requests/day)** as the baseline production operating standard.
2. **Tier 3 (1M requests/hour, ~1,200 RPS peak)** with autoscaling enabled in Kubernetes and Redis caching active.
3. Complete architectural readiness and partition key design to scale horizontally toward Tier 4 as infrastructure resources are provisioned.

