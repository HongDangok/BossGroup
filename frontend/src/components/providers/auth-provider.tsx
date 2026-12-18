"use client";

import { createContext, useContext, useMemo } from "react";
import type { SessionUser } from "@/features/auth/types";
import { hasPermission, isDealer } from "@/lib/auth/roles";

type AuthContextValue = {
  user: SessionUser;
  can: (permission?: string) => boolean;
  dealer: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      can: (permission?: string) => hasPermission(user, permission),
      dealer: isDealer(user),
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được dùng bên trong AuthProvider");
  }
  return context;
}
