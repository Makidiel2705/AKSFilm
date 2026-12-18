# Kho luu tru docker image tren azure (thực tế tách làm module riêng)
resource "azurerm_container_registry" "main" {
  name                = var.acr_name
  resource_group_name = var.resource_group_name
  location            = var.location
  sku                 = "Basic"
  admin_enabled       = false
}

# 1. Pool dành riêng cho hệ thống Kubernetes
resource "azurerm_kubernetes_cluster" "main" {
  name                = var.cluster_name
  location            = var.location
  resource_group_name = var.resource_group_name
  dns_prefix          = "aksdevopsdns"

  node_provisioning_profile {
    mode = "Manual" # Người dùng tự quản lý node pool
  }

  key_vault_secrets_provider {
    secret_rotation_enabled = true # Auto sync secret when change on vault
  }

  default_node_pool {
    name                         = "systempool"
    node_count                   = var.node_count_system
    vm_size                      = var.default_node_pool_size
    os_disk_size_gb              = 32
    auto_scaling_enabled         = false
    vnet_subnet_id               = var.vnet_subnet_id_default_node # Gan aks vao subnet da tao (aks chi o trong subnet 10.0.1.0/24)
    only_critical_addons_enabled = true                            # Tự động gắn Taint cấm Pod thường chạy vào (chỉ chạy pod system)
  }

  identity {
    type = "SystemAssigned"
  }

  network_profile {
    network_plugin      = "azure"
    network_plugin_mode = "overlay"
    load_balancer_sku   = "standard"
    service_cidr        = "10.2.0.0/16" # IP range của all service (clusterIP, nodeport,...) trong aks
    dns_service_ip      = "10.2.0.10"
  }
}

# 2. Pool tách riêng chuyên chạy Pod ứng dụng (Backend, Frontend...)
resource "azurerm_kubernetes_cluster_node_pool" "apps_node" {
  name                  = "userpool"
  kubernetes_cluster_id = azurerm_kubernetes_cluster.main.id
  vm_size               = var.app_node_pool_size
  vnet_subnet_id        = var.vnet_subnet_id_app_node
  max_pods              = 50 # Giới hạn tối đa 50 Pod trên mỗi Node

  # Tự động tăng giảm số lượng Worker Node theo tải
  auto_scaling_enabled = true
  min_count            = var.min_count_usernode
  max_count            = var.max_count_usernode
}

# Cap quyen pull image trên ACR cho the dinh danh AKS
resource "azurerm_role_assignment" "aks_acr_pull" {
  scope                = azurerm_container_registry.main.id                            # ID của phạm vi resource duoc cap quyen (ACR)
  role_definition_name = "AcrPull"                                                     # Ten quyen builtin tren azure
  principal_id         = azurerm_kubernetes_cluster.main.kubelet_identity[0].object_id # Object ID của đối tượng được nhận quyền (AKS cluster)
}
