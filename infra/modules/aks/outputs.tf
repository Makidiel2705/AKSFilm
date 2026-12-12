# Tên AKS cluster vừa tạo 
# Để chạy các lệnh CLI kết nối hoặc quản lý cụm
output "aks_cluster_name" {
  value = azurerm_kubernetes_cluster.main.name
}

#  địa chỉ máy chủ đăng nhập của Azure Container Registry (ACR)
# Dùng để docker login, push các Docker image,...
output "acr_login_server" {
  value = azurerm_container_registry.main.login_server
}

# Xuất ra toàn bộ nội dung file cấu hình truy cập Kubernetes (kubeconfig)
# để lưu thành file cấu hình cho công cụ kubectl hoặc truyền vào các hệ thống CI/CD
output "kube_config_raw" {
  value     = azurerm_kubernetes_cluster.main.kube_config_raw
  sensitive = true
}
