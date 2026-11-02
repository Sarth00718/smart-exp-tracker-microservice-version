# Docker & Local Containerization Guide

## 1. Prerequisites
- Docker Engine 24.0+ and Docker Compose v2.20+
- At least 4GB of free RAM allocated to Docker Desktop

## 2. Running the Complete Microservices Stack

To start the full environment (MongoDB, Redis, RabbitMQ, API Gateway, 11 Microservices, Prometheus, and Grafana):

```bash
docker compose up -d --build
```

### Checking Container Health
Verify that all 16 containers are running and healthy:

```bash
docker compose ps
```

Expected output includes:
- `smart-expense-mongodb` (healthy, port 27017)
- `smart-expense-redis` (healthy, port 6379)
- `smart-expense-rabbitmq` (healthy, ports 5672, 15672)
- `smart-expense-gateway` (healthy, port 5000)
- `smart-expense-auth` through `smart-expense-notification` (all healthy)
- `smart-expense-prometheus` (port 9090)
- `smart-expense-grafana` (port 3001)

## 3. Development Mode with Live Code Mounting

To start services in development mode with hot-reloading:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
```

## 4. Stopping and Teardown

```bash
docker compose down -v
```
*(The `-v` flag deletes local volumes. Omit `-v` if you wish to persist MongoDB and Redis data between runs).*

