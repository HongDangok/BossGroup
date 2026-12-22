import { apiFetch, bffFetch } from "@/lib/api/client";
import type {
  AccountRole,
  AccountView,
  CreateAccountInput,
  LoginInput,
  RegisterInput,
  SessionUser,
} from "./types";

export const authApi = {
  login(input: LoginInput) {
    return bffFetch<{ user: SessionUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  me() {
    return bffFetch<{ user: SessionUser }>("/api/auth/me");
  },
  logout() {
    return bffFetch<{ status: string }>("/api/auth/logout", { method: "POST" });
  },
  register(input: RegisterInput) {
    return apiFetch<{ status: string; message: string }>("auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

export const accountApi = {
  list() {
    return apiFetch<AccountView[]>("users");
  },
  roles() {
    return apiFetch<AccountRole[]>("users/roles");
  },
  create(input: CreateAccountInput) {
    return apiFetch<AccountView>("users", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  approve(id: string) {
    return apiFetch<AccountView>(`users/${id}/approve`, { method: "PATCH" });
  },
  lock(id: string) {
    return apiFetch<AccountView>(`users/${id}/lock`, { method: "PATCH" });
  },
  unlock(id: string) {
    return apiFetch<AccountView>(`users/${id}/unlock`, { method: "PATCH" });
  },
};
