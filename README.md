# 🏆 Bài 6.0 (Capstone Project): Hệ Thống DevOps End-to-End Trên Azure AKS

## 🎯 Mục tiêu
Chào mừng bạn đến với **Đồ án Tốt nghiệp (Capstone Project)** — nơi bạn tổng hợp toàn bộ kiến thức của cả 5 giai đoạn (Docker → Kubernetes → Terraform → GitHub Actions) thành một dự án hoàn chỉnh chuẩn doanh nghiệp, đủ sức đưa thẳng vào **CV / GitHub Portfolio** khi đi ứng tuyển Fresher/Junior DevOps!

---

## 🏗️ Kiến trúc tổng thể hệ thống

```text
[ Developer Push Code lên GitHub Repo ]
                   │
      ┌────────────┴────────────┐
      │ (Nếu sửa thư mục infra/)│ (Nếu sửa thư mục app/ hoặc k8s/)
      ▼                         ▼
┌───────────────────┐     ┌───────────────────────────────────────────┐
│ infra-ci.yml      │     │ app-cicd.yml                              │
│ - terraform fmt   │     │ 1. Unit Test (npm test)                   │
│ - terraform       │     │ 2. Build Multi-stage Image + Non-root     │
│   validate        │     │ 3. Trivy Security Scan (CRITICAL,HIGH)    │
└─────────┬─────────┘     │ 4. Azure OIDC Login -> Push Azure ACR     │
          │               │ 5. Deploy Staging (-n staging)            │
          ▼               │ 6. Manual Approval Gate (Production)      │
   [ Azure Cloud ]        │ 7. Deploy Prod + Auto-Rollback            │
   - VNet + NSG           └─────────────────────┬─────────────────────┘
   - ACR (AcrPull)                              │
   - AKS (system + userapps) ◄──────────────────┘
```

---

## 📂 Cấu trúc thư mục cần xây dựng trong `capstone/`

```text
capstone/
├── app/
│   ├── package.json
│   ├── server.js          # API Express có endpoint / và /health
│   ├── server.test.js     # Unit test cơ bản (dùng node --test)
│   ├── Dockerfile         # Multi-stage + non-root user + tini
│   └── .dockerignore
├── infra/                 # Hạ tầng Azure Terraform (Modularized)
│   ├── modules/
│   │   ├── network/       # VNet, Subnets (aks, db), NSG
│   │   └── aks/           # ACR, AKS (system + userapps), AcrPull RBAC
│   └── environments/
│       └── prod/          # versions.tf, variables.tf, main.tf, outputs.tf
├── k8s/                   # Bộ Kubernetes Manifests chuẩn Production
│   ├── namespace.yaml     # Tạo 2 namespace: staging và production
│   ├── configmap.yaml
│   ├── secret.yaml
│   ├── deployment.yaml    # RollingUpdate + 3 Probes + Requests/Limits
│   ├── service.yaml       # ClusterIP
│   ├── ingress.yaml       # Routing api.devops.local -> api-service
│   └── hpa.yaml           # Auto-scale 2 -> 10 Pods
└── .github/
    └── workflows/
        ├── infra-ci.yml   # Kiểm tra Terraform (paths: ['capstone/infra/**'])
        └── app-cicd.yml   # Pipeline CI/CD hoàn chỉnh cho App & K8s
```

---

## 📋 Yêu cầu kỹ thuật chi tiết

### Phần 1: `app/` (Đóng gói ứng dụng chuẩn bảo mật)
- [ ] Tạo ứng dụng Node.js nhỏ gọn (`package.json`, `server.js`, `server.test.js`) lắng nghe cổng `3000` và có route `/health` trả về HTTP `200`.
- [ ] `Dockerfile`: Áp dụng chuẩn Phase 1 (`node:20-alpine`, Multi-stage hoặc `npm ci --omit=dev`, chạy bằng user không phải root `USER node`, cài `tini` làm PID 1, `CMD` dạng exec form).

### Phần 2: `infra/` (Hạ tầng Azure chuẩn Module)
- [ ] Kế thừa bộ Module từ Bài 4.5 (`modules/network`, `modules/aks`, `environments/prod`), đảm bảo chạy sạch lệnh `terraform fmt -check -recursive` và `terraform validate`.

### Phần 3: `k8s/` (Điều phối Production trên AKS)
- [ ] `namespace.yaml`: Khai báo 2 Namespace `staging` và `production`.
- [ ] `deployment.yaml`: Kết hợp đầy đủ bài 3.1 + 3.3 + 3.4 (RollingUpdate `maxSurge: 1, maxUnavailable: 0`, `envFrom`, `startupProbe`, `readinessProbe`, `livenessProbe`, `resources.requests/limits`).
- [ ] `service.yaml`, `ingress.yaml`, `hpa.yaml`: Kết hợp hoàn chỉnh bài 3.2 + 3.5 + 3.6.

### Phần 4: `.github/workflows/` (Tự động hóa thông minh theo `paths:`)
- [ ] **`infra-ci.yml`:** Chỉ kích hoạt khi có thay đổi trong `infra/**` (`paths: ["capstone/infra/**"]`) → Chạy `terraform fmt -check -recursive`, `terraform init -backend=false`, `terraform validate`.
- [ ] **`app-cicd.yml`:** Chỉ kích hoạt khi push vào `main` và có thay đổi trong `app/**` hoặc `k8s/**` → Nối liền mạch 4 Jobs:
  1. `test`: Chạy `npm ci` & `npm test` trong thư mục `app`.
  2. `build-scan-push`: Build Docker, quét Trivy (`exit-code: "1"`), đăng nhập OIDC & Push lên ACR.
  3. `deploy-staging`: Deploy lên namespace `staging` (`kubectl apply` + `kubectl set image` + `rollout status`).
  4. `deploy-production`: `environment: production` (Approval Gate) → Deploy lên namespace `production` + Auto-Rollback nếu lỗi (`if: failure()`).

---

## 🛠️ Hướng dẫn hoàn thành
Đây là dự án tổng hợp lớn nhất khóa học — bạn có thể làm từng phần (`app/` → `infra/` → `k8s/` → `.github/workflows/`), xong phần nào nhắn tôi review phần đó, hoặc hoàn thành cả bộ rồi nhắn:
> *"Tôi đã làm xong Capstone Project"*!
