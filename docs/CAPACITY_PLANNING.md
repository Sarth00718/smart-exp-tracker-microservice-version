# Capacity Planning & Sizing Analysis

## 1. Workload Sizing Scenarios

```mermaid
flowchart TD
    Req["Incoming Requests"]
    Req --> T1["Scenario A: 1M Requests / Day<br/>12 - 50 RPS"]
    Req --> T2["Scenario B: 1M Requests / Hour<br/>280 - 1,200 RPS"]
    Req --> T3["Scenario C: 1M Requests / Second<br/>1,000,000 RPS"]

    T1 --> Infra1["2x t3.medium EKS Nodes<br/>MongoDB Atlas M10<br/>Single Redis t4g.small"]
    T2 --> Infra2["6x c6i.xlarge EKS Nodes<br/>MongoDB Atlas M30 with Read Replicas<br/>Clustered Redis m6g.large"]
    T3 --> Infra3["400+ Pods / 50x c6i.8xlarge Nodes<br/>16-Shard MongoDB Atlas Cluster<br/>Edge Caching & Distributed Kafka"]
```

## 2. Infrastructure Sizing by Workload

### Scenario A: 1 Million Requests Per Day (12 Avg RPS, ~50 Peak RPS)
- **Target Audience:** Up to 50,000 daily active users.
- **Compute Sizing:** 2x `t3.medium` worker nodes (4 vCPUs, 8 GB RAM).
- **Service Deployment:** 2 replicas for API Gateway and 1 replica per microservice.
- **Database:** MongoDB Atlas M10 (2 vCPU, 4GB RAM) with connection pool capped at 20 per pod.
- **Cache:** AWS ElastiCache Redis `cache.t4g.micro` (0.5 GB memory).
- **Estimated Monthly Cost:** \$180 - \$300 USD.

### Scenario B: 1 Million Requests Per Hour (280 Avg RPS, ~1,200 Peak RPS)
- **Target Audience:** 500,000+ daily active users with frequent dashboard refreshes.
- **Compute Sizing:** 6x `c6i.xlarge` worker nodes (24 vCPUs, 48 GB RAM).
- **Service Deployment:** 4 to 8 API Gateway pods, 4 Expense Service pods, 4 Analytics pods.
- **Database:** MongoDB Atlas M30 (4 vCPUs, 16 GB RAM) with secondary read replica.
- **Cache:** AWS ElastiCache Redis `cache.m6g.large` (6.3 GB memory, clustered).
- **Broker:** Amazon MQ RabbitMQ multi-AZ cluster.
- **Estimated Monthly Cost:** \$1,400 - \$2,600 USD.

### Scenario C: 1 Million Requests Per Second (Hyper-Scale Tier)
- **Target Audience:** Nation-scale payment or transaction switch.
- **Requirements:** Extensive edge termination (Cloudflare / CloudFront) to absorb static and read traffic, sharded MongoDB Atlas cluster across 16 to 32 shards, Kafka streaming backbone, and a fleet of 400 to 600 microservice pod replicas across multiple regions.
- **Estimated Monthly Cost:** \$60,000 - \$120,000+ USD.

