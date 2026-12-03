import { apiRequest } from "./api";

export interface AdminOrganization {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  usersCount?: number;
  logo?: string | null;
  logoUrl?: string | null;
}

export interface AdminUser {
  id: number;
  organizationId: number;
  username: string;
  isActive: boolean;
  isDev: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  organization?: Pick<AdminOrganization, "id" | "code" | "name" | "isActive">;
}

export interface CreateOrganizationRequest {
  code: string;
  name: string;
  adminUser: { username: string; password: string };
}

export const getOrganizations = (includeInactive = false) =>
  apiRequest<AdminOrganization[]>(`/admin/organizations${includeInactive ? "?includeInactive=true" : ""}`);

export const getOrganization = (id: number) =>
  apiRequest<AdminOrganization>(`/admin/organizations/${id}`);

export const createOrganization = (body: CreateOrganizationRequest) =>
  apiRequest<{ organization: AdminOrganization; adminUser: AdminUser }>("/admin/organizations", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const updateOrganization = (
  id: number,
  body: { code?: string; name?: string; logo?: File },
) => {
  const formData = new FormData();
  if (body.code !== undefined) formData.append("code", body.code);
  if (body.name !== undefined) formData.append("name", body.name);
  if (body.logo) formData.append("logo", body.logo);

  return apiRequest<AdminOrganization>(`/admin/organizations/${id}`, {
    method: "PATCH",
    body: formData,
  });
};

export const updateOrganizationStatus = (id: number, isActive: boolean) =>
  apiRequest<AdminOrganization>(`/admin/organizations/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });

export const getOrganizationUsers = (id: number, includeInactive = false) =>
  apiRequest<AdminUser[]>(`/admin/organizations/${id}/users${includeInactive ? "?includeInactive=true" : ""}`);

export const createOrganizationUser = (id: number, body: { username: string; password: string }) =>
  apiRequest<AdminUser>(`/admin/organizations/${id}/users`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getAdminUser = (id: number) =>
  apiRequest<AdminUser>(`/admin/users/${id}`);

export const updateAdminUser = (id: number, body: { username: string }) =>
  apiRequest<AdminUser>(`/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const updateAdminUserStatus = (id: number, isActive: boolean) =>
  apiRequest<AdminUser>(`/admin/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });

export const resetAdminUserPassword = (id: number, password: string) =>
  apiRequest<AdminUser>(`/admin/users/${id}/password`, {
    method: "PATCH",
    body: JSON.stringify({ password }),
  });
