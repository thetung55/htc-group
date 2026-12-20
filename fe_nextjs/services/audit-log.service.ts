import api from "@/lib/api";
import type { ApiResponse } from "@/types/api";

export type AuditActionType =
  | "Create"
  | "Update"
  | "Delete"
  | "Login"
  | "LoginFailed"
  | "Logout"
  | "ChangePassword"
  | "ResetPassword"
  | "ActionFailed"
  | "ActionExecuted";

export type AuditActorType = "User" | "System" | "Cli" | "Guest";

export interface AuditLogSummary {
  id: string;
  userId: string | null;
  userName: string | null;
  actorType: AuditActorType | string;
  /** Job, webhook or command name; null for people. */
  source: string | null;
  action: AuditActionType | string;
  entityName: string;
  entityId: string | null;
  changedColumns: string[];
  ipAddress: string | null;
  requestPath: string | null;
  httpMethod: string | null;
  traceId: string | null;
  createdAt: string;
}

export interface AuditLogListResult {
  items: AuditLogSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  entityNames: string[];
}

export interface AuditLogDetail extends AuditLogSummary {
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  userAgent: string | null;
  relatedLogs: AuditLogSummary[];
}

export interface AuditLogQuery {
  page?: number;
  pageSize?: number;
  userId?: string;
  action?: string;
  actorType?: string;
  entityName?: string;
  entityId?: string;
  traceId?: string;
  fromDate?: string;
  toDate?: string;
  keyword?: string;
}

export const auditLogService = {
  list: async (params: AuditLogQuery = {}): Promise<ApiResponse<AuditLogListResult>> => {
    const cleanParams: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") cleanParams[k] = v;
    }
    const { data } = await api.get<ApiResponse<AuditLogListResult>>("/api/admin/audit-logs", {
      params: cleanParams,
    });
    return data;
  },

  getById: async (id: string): Promise<ApiResponse<AuditLogDetail>> => {
    const { data } = await api.get<ApiResponse<AuditLogDetail>>(`/api/admin/audit-logs/${id}`);
    return data;
  },
};
