import api, { anonymousApi } from "@/lib/api";
import type { ApiResponse } from "@/types/api";
import type {
  LoginRequest, LoginResponse, AuthUser, ChangePasswordRequest, ForgotPasswordRequest, ResetPasswordRequest,
} from "@/types/auth";
import type { User, UpdateUserRequest } from "@/types/user";

export const authService = {
  login: async (data: LoginRequest) => {
    const response = await anonymousApi.post<ApiResponse<LoginResponse>>(
      "/api/auth/login",
      data
    );
    return response.data;
  },

  me: async () => {
    const response = await api.get<ApiResponse<AuthUser>>("/api/auth/me");
    return response.data;
  },

  logout: async () => {
    const response = await api.post<ApiResponse>("/api/auth/logout");
    return response.data;
  },

  refresh: async (accessToken: string, refreshToken: string) => {
    const response = await anonymousApi.post<
      ApiResponse<{ accessToken: string; refreshToken: string }>
    >("/api/auth/refresh", {
      accessToken,
      refreshToken,
    });
    return response.data;
  },

  /** Profile of the signed-in user (no Users.* permission needed). */
  getProfile: async () => {
    const response = await api.get<ApiResponse<User>>("/api/auth/profile");
    return response.data;
  },

  /** Replaces the signed-in user's profile: a null / missing field is cleared. */
  updateProfile: async (data: UpdateUserRequest) => {
    const response = await api.put<ApiResponse>("/api/auth/profile", data);
    return response.data;
  },

  /** Returns a new token pair: the API revokes every session, this one continues with the new tokens. */
  changePassword: async (data: ChangePasswordRequest) => {
    const response = await api.post<ApiResponse<LoginResponse>>("/api/auth/change-password", data);
    return response.data;
  },

  /** Always succeeds with the same message, whether or not the email is registered. */
  forgotPassword: async (data: ForgotPasswordRequest) => {
    const response = await anonymousApi.post<ApiResponse>("/api/auth/forgot-password", data);
    return response.data;
  },

  resetPassword: async (data: ResetPasswordRequest) => {
    const response = await anonymousApi.post<ApiResponse>("/api/auth/reset-password", data);
    return response.data;
  },
};
