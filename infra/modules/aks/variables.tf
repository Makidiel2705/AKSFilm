variable "acr_name" {
  type        = string
  description = "Container Registry Name"
}

variable "resource_group_name" {
  type        = string
  description = "Resource Group Name"
}

variable "location" {
  type        = string
  description = "Location"
}

variable "cluster_name" {
  type        = string
  description = "Cluster Name"
}

variable "node_count_system" {
  type        = number
  description = "Number of node of system pool"
  default     = 1
}

variable "min_count_usernode" {
  type        = number
  description = "Number of node of user pool"
  default     = 1
}

variable "max_count_usernode" {
  type        = number
  description = "Number of node of user pool"
  default     = 2
}

variable "vnet_subnet_id_default_node" {
  type        = string
  description = "vnet subnet id of default node pool"
}

variable "vnet_subnet_id_app_node" {
  type        = string
  description = "vnet subnet id of app node pool"
}

variable "default_node_pool_size" {
  type        = string
  description = "default node pool size"
  default     = "Standard_D2s_v4"
}

variable "app_node_pool_size" {
  type        = string
  description = "app node pool size"
  default     = "Standard_B2als_v2"
}
