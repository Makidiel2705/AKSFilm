# 1. Tạo Resource Group chung cho môi trường Dev
resource "azurerm_resource_group" "main" {
  name     = "aksdevops-${var.environment}"
  location = var.location
}

# 2. Gọi Module Networking
module "network" {
  source = "../../modules/networks" # Đường dẫn tới thư mục networks

  # Truyền biến
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  vnet_name           = "vnet-${var.environment}"
}

# 3. Gọi module AKS
module "aks" {
  source = "../../modules/aks" # Đường dẫn tới thư mục aks

  # Truyền biến
  acr_name                    = "acr${var.environment}film"
  resource_group_name         = azurerm_resource_group.main.name
  location                    = azurerm_resource_group.main.location
  cluster_name                = "aks-${var.environment}"
  vnet_subnet_id_default_node = module.network.aks_subnet_id
  vnet_subnet_id_app_node     = module.network.aks_subnet_id
  node_count_system           = 1
  min_count_usernode          = 1
  max_count_usernode          = 2
}

#4 Gọi module Key Vault
module "keyvault" {
  source = "../../modules/keyvaults" # Đường dẫn tới thư mục keyvaults

  # Truyền biến
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  vault_name          = "appvaulthub"
  principal_id        = module.aks.keyvault_csi_object_id
}
