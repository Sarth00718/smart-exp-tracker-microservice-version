# Kubernetes Deployment Guide

## 1. Overview
The microservices stack is prepared for deployment on Kubernetes using standard declarative manifests or Helm charts.

## 2. Directory Layout
```
infrastructure/kubernetes/
├── base/
│   ├── namespace.yaml
│   ├── configmaps.yaml
│   ├── secrets.yaml
│   ├── api-gateway.yaml
│   └── microservices.yaml
└── overlays/
    ├── dev/
    └── prod/
```

## 3. Deploying to a Kubernetes Cluster

1. Ensure `kubectl` is connected to your target cluster:
   ```bash
   kubectl cluster-info
   ```

2. Apply the namespace, configmaps, and secrets:
   ```bash
   kubectl apply -f infrastructure/kubernetes/base/namespace.yaml
   kubectl apply -f infrastructure/kubernetes/base/configmaps.yaml
   kubectl apply -f infrastructure/kubernetes/base/secrets.yaml
   ```

3. Deploy API Gateway and Microservices:
   ```bash
   kubectl apply -f infrastructure/kubernetes/base/api-gateway.yaml
   kubectl apply -f infrastructure/kubernetes/base/microservices.yaml
   ```

4. Verify pod rollout:
   ```bash
   kubectl get pods -n smart-expense -w
   ```

## 4. Horizontal Pod Autoscaling (HPA) Verification
To inspect active HPA policies and scaling targets:
```bash
kubectl get hpa -n smart-expense
```
The API Gateway and Expense Service automatically scale out when CPU utilization crosses 65%.

