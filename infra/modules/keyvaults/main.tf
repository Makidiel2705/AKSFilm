data "azurerm_client_config" "current" {}

resource "azurerm_key_vault" "keyvault" {
  name                        = var.vault_name
  location                    = var.location
  resource_group_name         = var.resource_group_name
  rbac_authorization_enabled  = true # use RBAC
  enabled_for_disk_encryption = true
  tenant_id                   = data.azurerm_client_config.current.tenant_id # tenantid of account running
  soft_delete_retention_days  = 7
  purge_protection_enabled    = false

  sku_name = "standard"
}

# cấp quyền cho add-on CSI driver AKS (chỉ đọc secret)
resource "azurerm_role_assignment" "aks_keyvault_secrets_user" {
  scope                = azurerm_key_vault.keyvault.id # ID của phạm vi resource duoc cap quyen (keyvault)
  role_definition_name = "Key Vault Secrets User"      # Ten quyen builtin tren azure
  principal_id         = var.principal_id              # Object ID của đối tượng được nhận quyền (Addon CSI trong AKS Cluster)
}

# Cấp quyền cho chính account
resource "azurerm_role_assignment" "admin_kv" {
  scope                = azurerm_key_vault.keyvault.id
  role_definition_name = "Key Vault Administrator"
  principal_id         = data.azurerm_client_config.current.object_id
}
