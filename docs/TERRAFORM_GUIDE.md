# Terraform Infrastructure Guide

## 1. Overview
The Terraform configuration in `infrastructure/terraform/` automates the provisioning of:
- A multi-AZ Virtual Private Cloud (VPC) with public and private subnets.
- NAT Gateways for secure private subnet outbound access.
- An Amazon EKS cluster with managed node groups running on compute-optimized `c6i.xlarge` EC2 instances.
- 12 Amazon ECR container image repositories with vulnerability scanning enabled.

## 2. Variables & Configuration

Create a `terraform.tfvars` file (do not commit to version control):
```hcl
aws_region   = "us-east-1"
cluster_name = "smart-expense-eks"
environment  = "production"
```

## 3. Remote State Configuration
The backend is configured in `main.tf` to use an S3 bucket with DynamoDB state locking:
- S3 Bucket: `smart-expense-terraform-state`
- DynamoDB Table: `smart-expense-tflocks`
- Encryption: Enabled (AES-256)

## 4. Execution Workflow
1. Initialize providers: `terraform init`
2. Validate syntax: `terraform validate`
3. Review plan: `terraform plan`
4. Apply changes: `terraform apply`
5. Destroy environment: `terraform destroy` (run only when decommissioning infrastructure)

