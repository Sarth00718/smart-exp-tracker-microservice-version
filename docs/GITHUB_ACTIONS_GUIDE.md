# CI/CD & GitHub Actions Automation Guide

## 1. Pipeline Overview
The CI/CD pipeline defined in `.github/workflows/` automates code quality checks, vulnerability scanning, Docker image building, and pushing to Amazon ECR.

```mermaid
flowchart LR
    Push["Developer Push / PR"] --> Lint["Unit Tests & Lint"]
    Lint --> Scan["Trivy Vulnerability Scan"]
    Scan --> Build["Docker Multi-Stage Build"]
    Build --> ECR["Amazon ECR Registry"]
    ECR --> Argo["ArgoCD Auto-Sync"]
```

## 2. GitHub Secrets Setup
To enable the continuous deployment workflow, configure the following repository secrets in GitHub:
- `AWS_ACCESS_KEY_ID`: IAM user with ECR push and EKS deployment permissions.
- `AWS_SECRET_ACCESS_KEY`: Associated IAM secret key.
- `AWS_REGION`: Target region (e.g., `us-east-1`).
- `ECR_REGISTRY`: Amazon ECR URL (`<account-id>.dkr.ecr.us-east-1.amazonaws.com`).

## 3. Branching Strategy
- `develop`: Triggers automated unit testing and builds to the staging environment.
- `main`: Triggers production image builds with semantic version tags and notifies ArgoCD for deployment.

