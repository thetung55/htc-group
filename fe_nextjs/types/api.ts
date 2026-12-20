// ========== API Response wrapper (khớp với BE ApiResponse<T>) ==========
/** One error detail; `field` is the camelCase request field for validation errors (code 1001), null otherwise. */
export interface ApiError {
  field: string | null;
  code: number;
  message: string;
}

/** Error codes: ProjectCore/docs/error-codes.md. Messages are Vietnamese. */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
  /** Main error code on failure, null on success. */
  errorCode: number | null;
  errors: ApiError[];
  /** On failure: id to find the request's logs in Grafana and its rows in the audit log. */
  traceId?: string | null;
}

// ========== Pagination (khớp với BE PagedResult<T>) ==========
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

// ========== Base audit fields (khớp với BE DomainDto) ==========
export interface DomainDto {
  status: string;
  createdBy?: string;
  createdDate?: string;
  updatedBy?: string;
  updatedDate?: string;
}
