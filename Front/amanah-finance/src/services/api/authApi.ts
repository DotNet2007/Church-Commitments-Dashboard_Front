import { apiRequest } from "./api";

export interface AuthOrganization {
  id: number;
  code?: string | null;
  name?: string | null;
  logo?: string | null;
}

export interface AuthUser {
  id: number;
  username: string;
  isDev: boolean;
  organizationId?: number | null;
  // Login response shape
  organization?: AuthOrganization | null;
  // /auth/me may currently return these flattened fields
  organizationName?: string | null;
  organizationLogo?: string | null;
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


export interface UpdateOrganizationProfileInput {
  name?: string;
  logo?: File | null;
}

export interface UpdatedOrganizationProfile {
  id?: number;
  code?: string | null;
  name?: string | null;
  logo?: string | null;
  logoUrl?: string | null;
}

/** Updates the signed-in user's organization profile. */
export function updateOrganizationProfile(
  input: UpdateOrganizationProfileInput,
  user: AuthUser,
) {
  const formData = new FormData();
  if (input.name !== undefined) formData.append("name", input.name);
  if (input.logo) formData.append("logo", input.logo);

  const endpoint = user.isDev
    ? `/admin/organizations/${user.organization?.id ?? user.organizationId}`
    : "/organizations/me";

  if (user.isDev && !(user.organization?.id ?? user.organizationId)) {
    throw new Error("تعذر تحديد المؤسسة المرتبطة بحساب المطور.");
  }

  return apiRequest<UpdatedOrganizationProfile>(endpoint, {
    method: "PATCH",
    body: formData,
  });
}
