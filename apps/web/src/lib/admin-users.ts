
import { apiFetch } from "./api";

export type AdminUserRole = "user" | "admin";

export interface AdminUser {
    id: string;
    name: string;
    email: string;
    role: AdminUserRole;
    emailVerified: boolean;
    createdAt: string;
}

export interface AdminUsersResponse {
    success: boolean;
    count: number;
    users: AdminUser[];
}

export interface AdminUserResponse {
    success: boolean;
    user: AdminUser;
}

export interface AdminUserMutationResponse {
    success: boolean;
    message?: string;
    user?: AdminUser;
}

export interface AdminUserUpdateInput {
    name?: string;
    email?: string;
}

export async function getAdminUsers(): Promise<AdminUsersResponse> {
    return apiFetch<AdminUsersResponse>("/users");
}

export async function getAdminUser(
    id: string
): Promise<AdminUserResponse> {
    return apiFetch<AdminUserResponse>(
        `/users/${encodeURIComponent(id)}`
    );
}

export async function updateAdminUser(
    id: string,
    data: AdminUserUpdateInput
): Promise<AdminUserMutationResponse> {
    return apiFetch<AdminUserMutationResponse>(
        `/users/${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            body: JSON.stringify(data),
        }
    );
}

export async function changeAdminUserRole(
    id: string,
    role: AdminUserRole
): Promise<AdminUserMutationResponse> {
    return apiFetch<AdminUserMutationResponse>(
        `/users/${encodeURIComponent(id)}/role`,
        {
            method: "PATCH",
            body: JSON.stringify({ role }),
        }
    );
}

export async function deleteAdminUser(
    id: string
): Promise<AdminUserMutationResponse> {
    return apiFetch<AdminUserMutationResponse>(
        `/users/${encodeURIComponent(id)}`,
        {
            method: "DELETE",
        }
    );
}
