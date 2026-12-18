import { apiFetch, bffFetch } from "@/lib/api/client";
import type {
  AccountRole,
  AccountView,
  CreateAccountInput,
  LoginInput,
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
};

export const accountApi = {
  list() {
    return apiFetch<AccountView[]>("api/v1/users");
  },
  roles() {
    return apiFetch<AccountRole[]>("api/v1/users/roles");
  },
  create(input: CreateAccountInput) {
    return apiFetch<AccountView>("api/v1/users", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};
