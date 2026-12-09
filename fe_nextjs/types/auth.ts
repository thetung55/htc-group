export interface LoginRequest {
  userNameOrEmail: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUser {
  id: string;
  userName: string;
  email: string;
  permissions: string[];
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

/** POST /api/auth/refresh: the user's permissions are read again from the database. */
export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

/** POST /api/auth/change-password → a new token pair (every other session is revoked). */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

/** POST /api/auth/reset-password: token from the reset email link (?token=…). */
export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
