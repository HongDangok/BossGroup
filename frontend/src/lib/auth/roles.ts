import type { SessionUser } from "@/features/auth/types";

export function isDealer(user: Pick<SessionUser, "roles">): boolean {
  return user.roles.some((role) => role.startsWith("DEALER_"));
}

export function homePath(user: Pick<SessionUser, "roles">): string {
  return isDealer(user) ? "/dealer" : "/dashboard";
}

export function hasAnyRole(user: Pick<SessionUser, "roles">, roles: string[]): boolean {
  return user.roles.some((role) => roles.includes(role));
}

/** ADMIN được xem là siêu quyền ở tầng UI; backend vẫn là nơi kiểm soát cuối. */
export function hasPermission(
  user: Pick<SessionUser, "roles" | "permissions">,
  permission?: string,
): boolean {
  if (!permission) return true;
  if (user.roles.includes("ADMIN")) return true;
  return user.permissions.includes(permission);
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Quản trị hệ thống",
  SALES: "Kinh doanh",
  TECHNICAL: "Kỹ thuật",
  FACTORY: "Xưởng sản xuất",
  WAREHOUSE: "Kho",
  ACCOUNTANT: "Kế toán",
  DEALER_ADMIN: "Quản trị đại lý",
  DEALER_STAFF: "Nhân viên đại lý",
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}
