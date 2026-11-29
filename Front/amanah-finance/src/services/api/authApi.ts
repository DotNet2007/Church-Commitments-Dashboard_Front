import { apiRequest } from "./api";

export interface AuthUser {
  id: number;
  username: string;
  isDev: boolean;
  organization?: {
    id: number;
    code: string;
    name: string;
  } | null;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: "Bearer" | string;
  expiresIn: string;
  user: AuthUser;
}

export async function loginRequest(username: string, password: string) {
  return apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify({ username, password }),
  });
}

export function getCurrentUser() {
  return apiRequest<AuthUser>("/auth/me", {
    redirectOnUnauthorized: false,
  });
}