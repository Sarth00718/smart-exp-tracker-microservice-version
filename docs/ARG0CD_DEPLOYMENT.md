# ArgoCD GitOps Deployment Guide

## 1. Overview
ArgoCD provides declarative, GitOps-based continuous delivery. The state of the cluster is maintained in Git (`infrastructure/kubernetes/base/`), and ArgoCD continuously reconciles differences between the Git repository and live cluster state.

## 2. Installing ArgoCD on EKS
```bash
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

To access the ArgoCD Web UI:
```bash
kubectl port-forward svc/argocd-server -n argocd 8080:443
```
Initial admin password:
```bash
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d
```

## 3. Registering the Application
Apply the application manifest in `infrastructure/argocd/application.yaml`:
```bash
kubectl apply -f infrastructure/argocd/application.yaml
```

## 4. Automated Self-Healing & Pruning
The application spec enables:
- `automated.prune = true`: Automatically removes Kubernetes resources deleted from Git.
- `automated.selfHeal = true`: Overwrites manual out-of-band cluster modifications with the desired Git configuration.

