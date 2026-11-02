# AWS EKS Production Deployment Guide

## 1. Cloud Architecture on AWS

```mermaid
flowchart TD
    Route53["AWS Route 53 (DNS)"] --> ACM["AWS Certificate Manager (TLS)"]
    ACM --> ALB["AWS Application Load Balancer"]
    
    subgraph VPC ["AWS VPC (10.0.0.0/16)"]
        subgraph PublicSubnets ["Public Subnets (us-east-1a, 1b, 1c)"]
            ALB
            NAT["NAT Gateways"]
        end

        subgraph PrivateSubnets ["Private Subnets (EKS Managed Nodes)"]
            EKS["Amazon EKS Cluster (1.29)"]
            EKS --> PodGW["API Gateway Pods"]
            EKS --> PodSvcs["Microservices Pods"]
        end
    end

    PodSvcs --> Atlas[("MongoDB Atlas (Dedicated VPC Peering)")]
    PodSvcs --> ElastiCache[("AWS ElastiCache Redis Cluster")]
    PodSvcs --> AmazonMQ["Amazon MQ / RabbitMQ Cluster"]
    PodSvcs --> Groq["Groq Cloud API (Egress via NAT)"]
```

## 2. Infrastructure Deployment Steps

### Step 1: Provision Infrastructure via Terraform
```bash
cd infrastructure/terraform
terraform init
terraform plan -out=tfplan
terraform apply tfplan
```
*(Requires AWS credentials with permissions for VPC, IAM, EKS, and ECR).*

### Step 2: Configure kubectl for EKS
```bash
aws eks update-kubeconfig --region us-east-1 --name smart-expense-eks
```

### Step 3: Build and Push Docker Images to Amazon ECR
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com

# Example: API Gateway
docker build -t smart-expense/api-gateway -f api-gateway/Dockerfile .
docker tag smart-expense/api-gateway:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/smart-expense/api-gateway:latest
docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/smart-expense/api-gateway:latest
```

### Step 4: Deploy Using Helm
```bash
helm upgrade --install smart-expense ./infrastructure/helm/smart-expense-chart -n smart-expense --create-namespace
```

