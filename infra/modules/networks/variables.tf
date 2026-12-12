variable "vnet_name" {
  type        = string
  description = "VNet Name"
}

variable "resource_group_name" {
  type        = string
  description = "Resource Group Name"
}

variable "location" {
  type        = string
  description = "Location"
}

variable "address_space" {
  type        = list(string)
  description = "VNet address space"
  default     = ["10.0.0.0/16"]
}

variable "aks_subnet_prefix" {
  type        = list(string)
  description = "aks subnet space"
  default     = ["10.0.1.0/24"]
}
