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
