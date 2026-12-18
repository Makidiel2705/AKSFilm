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

# Tên ngắn của ACR 
output "acr_name" {
  value = trimsuffix(module.aks.acr_login_server, ".azurecr.io")
}

# Tên Resource Group chứa AKS 
output "aks_resource_group" {
  value = azurerm_resource_group.main.name
}

output "keyvault_csi_client_id" {
  value = module.aks.keyvault_csi_client_id
}
