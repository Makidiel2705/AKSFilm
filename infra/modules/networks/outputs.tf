# Xuất ra ID của subnet để AKS gắn vào
output "aks_subnet_id" {
  value       = azurerm_subnet.aks.id
  description = "ID Subnet AKS"
}
