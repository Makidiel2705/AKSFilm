# Tên AKS cluster vừa tạo 
# Để chạy các lệnh CLI kết nối hoặc quản lý cụm
output "aks_cluster_name" {
  value = module.aks.aks_cluster_name
}

#  địa chỉ máy chủ đăng nhập của Azure Container Registry (ACR)
# Dùng để docker login, push các Docker image,...
output "acr_login_server" {
  value = module.aks.acr_login_server
}
