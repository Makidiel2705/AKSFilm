# AKSFilm — End-to-End DevOps Portfolio on Azure AKS

Ứng dụng web tra cứu phim (Node.js / Express + MongoDB Atlas) được triển khai hoàn chỉnh theo quy trình DevOps trên **Azure Kubernetes Service (AKS)** — từ hạ tầng IaC, bảo mật secrets, CI/CD tự động, HTTPS cho tới giám sát bằng Prometheus & Grafana.

- **Live Demo (Prod):** https://aksfilm.malaysiawest.cloudapp.azure.com/
- **Repository:** https://github.com/Makidiel2705/AKSFilm

---

## Kiến trúc tổng quan

```text
GitHub Push (main)
   ├── infra/**  ──► infra-ci.yml   ──► Terraform (fmt / validate / plan / apply) ──► Azure (VNet, ACR, AKS, Key Vault)
   ├── app/**    ──► app-cicd.yml   ──► Jest Test ─► Build ─► Trivy Scan ─► OIDC Push ACR ─► Staging ─► [Approval] ─► Prod (+ Rollback)
   └── k8s/**    ──► k8s-cd.yml     ──► Apply Manifests ─► Staging ─► [Approval] ─► Production

Internet ──► HTTPS (cert-manager / Let's Encrypt) ──► Ingress Nginx ──► Service (ClusterIP) ──► Pods (Node.js 22)
                                                                                                    ├──► MongoDB Atlas (credentials từ Azure Key Vault CSI)
                                                                                                    └──► /metrics ◄── Prometheus ──► Grafana Dashboard
```

---

## Công nghệ & Điểm nhấn kỹ thuật

| Tầng | Triển khai thực tế |
| :--- | :--- |
| **Application** | Node.js 22, Express 5, Mongoose 8, static frontend (`app/public/`), Graceful Shutdown (`SIGTERM`). |
| **Database** | **MongoDB Atlas** (`sample_mflix`). Credentials không lưu trong Git — quản lý tập trung trên **Azure Key Vault**. |
| **Container** | Multi-stage `Dockerfile` (`node:22-alpine`, `npm ci --omit=dev`, gỡ `npm/npx` ở bản prod, non-root `USER node`, `tini` làm PID 1). |
| **Infrastructure (Terraform)** | Modularized (`infra/modules/`: `networks`, `aks`, `keyvaults`). Tách `systempool` (critical addons) & `userpool` (autoscaling 1–2 node). Gắn RBAC `AcrPull` và `Key Vault Secrets User`. Remote state trên Azure Blob Storage. |
| **CI/CD (GitHub Actions)** | 3 workflow tách theo `paths`: `app-cicd.yml`, `infra-ci.yml`, `k8s-cd.yml`. Đăng nhập Azure bằng **OIDC** (không lưu client secret), quét lỗ hổng **Trivy** (`CRITICAL,HIGH`), **Environment Approval Gate** cho Production và tự động `rollout undo` khi deploy lỗi. |
| **Kubernetes** | Tách 2 namespace `staging` & `production`. `RollingUpdate` (`maxSurge: 1, maxUnavailable: 0`), đủ 3 probes (`startup`/`readiness`/`liveness`), `resources` requests/limits, **HPA** (CPU/RAM + stabilization window), **cert-manager** (Let's Encrypt TLS), **Secrets Store CSI Driver** đồng bộ Key Vault → K8s Secret. |
| **Observability** | Mở `GET /metrics` bằng **`prom-client`** theo chuẩn **RED** (`aksfilm_http_requests_total`, `aksfilm_http_request_duration_seconds`, `aksfilm_http_requests_in_flight`, `aksfilm_app_errors_total`). Có **chống High Cardinality** (chuẩn hóa Express route, gom 404 về `UNMATCHED_ROUTE`, phân loại lỗi theo Enum, lọc `undefined`/`null`). `kube-prometheus-stack` với PVC (`managed-csi`, `4Gi`), `ServiceMonitor` và **Grafana Dashboard-as-Code** (nạp qua `ConfigMap` nhãn `grafana_dashboard: "1"`). |

---

## Cấu trúc thư mục

```text
AKSFilm/
├── .github/workflows/   # app-cicd.yml, infra-ci.yml, k8s-cd.yml
├── app/                 # Express API, Dockerfile, Jest tests, utils/metrics.js
├── infra/               # Terraform modules (networks, aks, keyvaults) & environments/prod
└── k8s/                 # Deployment, Service, Ingress, HPA, ClusterIssuer, SecretProviderClass,
                         # ServiceMonitor, custom-values.yaml, grafana-dashboard-cm.yaml
```

---

## Hướng dẫn chạy & triển khai nhanh

```powershell
# 1. Chạy test ứng dụng
cd app && npm ci && npm test

# 2. Kiểm tra hạ tầng Terraform
cd ../infra/environments/prod
terraform init -backend=false
terraform fmt -check -recursive && terraform validate

# 3. Cài Monitoring Stack (Helm) & cấu hình liên quan
helm upgrade --install prometheus prometheus-community/kube-prometheus-stack `
  -n monitoring --create-namespace -f k8s/custom-values.yaml
kubectl apply -f k8s/cluster-issuer.yaml
kubectl apply -f k8s/servicemonitor.yaml
kubectl apply -f k8s/grafana-dashboard-cm.yaml
```

---

## Hạn chế hiện tại & hướng cải tiến cho Production thực tế

Để giữ chi phí và độ phức tạp phù hợp với quy mô demo, một số hạng mục chưa triển khai đầy đủ:

- **Tách probes & port nội bộ:** Tách `/health/live` (chỉ kiểm tra process) khỏi `/health/ready` (kiểm tra DB), và chuyển `/metrics` sang port riêng không đi qua Ingress.
- **Bảo mật API & Mạng:** Bổ sung AuthN/AuthZ (JWT + RBAC), Rate Limiting, `helmet`, lọc NoSQL injection, `NetworkPolicy` cô lập `staging`/`production` và hardening `securityContext` trên Deployment.
- **Độ sẵn sàng cao (HA):** Dùng multi-node + Availability Zones, `PodDisruptionBudget`, `topologySpreadConstraints`, tránh dòng VM burstable cho `userpool`, và chuyển sang GitOps (ArgoCD) để đồng bộ tag image thay vì vừa `set image` vừa `apply`.
- **Observability:** Bổ sung `PrometheusRule` + Alertmanager (gửi cảnh báo Slack/Email) và log tập trung (Loki hoặc Azure Container Insights).
