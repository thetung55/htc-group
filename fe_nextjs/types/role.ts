import type { DomainDto } from "./api";

// ========== Role entity (khớp với BE RoleDto) ==========
export interface Role extends DomainDto {
  id: string;
  name: string;
  description?: string;
  permissionIds: string[];
  permissionCount: number;
  /** Active users having the role. */
  userCount: number;
  /** Administrator role: always every permission, cannot be edited or deleted. */
  isLocked: boolean;
}

// ========== Request DTOs (khớp với BE Request models) ==========
export interface CreateRoleRequest {
  roleName: string;
  description?: string;
  permissionIds?: string[];
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
}

// ========== Permission catalog (GET /api/permissions) ==========
export interface PermissionItem {
  id: string;
  /** MODULE.ACTION, uppercase (same as in the JWT). */
  code: string;
  action: string;
  /** Vietnamese action name, e.g. "Thêm mới". */
  name: string;
  /** Codes the admin UI also needs to use this permission (suggestion). */
  dependsOn: string[];
}

export interface PermissionModule {
  module: string;
  /** Vietnamese module name, e.g. "Sản phẩm". */
  name: string;
  group: string;
  permissions: PermissionItem[];
}
