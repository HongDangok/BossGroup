"use client";

import { KeyRound, ShieldCheck, User2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";
import { roleLabel } from "@/lib/auth/roles";
import { initials } from "@/lib/format";

export function SettingsView() {
  const { user, dealer } = useAuth();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={dealer ? "Đại lý" : "Hệ thống"}
        title="Cài đặt"
        description="Thông tin tài khoản, vai trò và quyền đang áp dụng trên phiên hiện tại."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <User2 className="size-4 text-brand-700" />
              Tài khoản
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-950 text-sm font-semibold text-white">
                {initials(user.displayName)}
              </span>
              <div>
                <p className="font-semibold text-brand-950">{user.displayName}</p>
                <p className="text-[11px] text-muted-foreground">@{user.username}</p>
              </div>
            </div>
            <InfoRow label="Mã tenant" value={<span className="font-mono">{user.tenantCode}</span>} />
            <InfoRow label="Tenant ID" value={<span className="font-mono text-[11px]">{user.tenantId}</span>} />
            <InfoRow label="Kênh truy cập" value={dealer ? "Đại lý" : "Nội bộ"} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-brand-700" />
              Vai trò & quyền
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-sm">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Vai trò</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {user.roles.map((role) => (
                  <Badge key={role} variant="info">
                    {roleLabel(role)}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                Quyền ({user.permissions.length})
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {user.permissions.length > 0 ? (
                  user.permissions.map((permission) => (
                    <span
                      key={permission}
                      className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                    >
                      {permission}
                    </span>
                  ))
                ) : (
                  <span className="text-[12px] text-muted-foreground">
                    ADMIN sử dụng toàn quyền hệ thống.
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <KeyRound className="size-4 text-brand-700" />
            Phiên đăng nhập
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 pt-0 text-[13px] text-muted-foreground">
          <p>
            Phiên dùng JWT lưu trong cookie httpOnly (không lưu localStorage). BFF tự động làm mới
            access token khi hết hạn và đăng xuất khi refresh token bị thu hồi.
          </p>
          <p>
            Muốn thay đổi mật khẩu hoặc thông tin cá nhân, liên hệ quản trị viên tenant — backend
            hiện chưa mở API tự phục vụ cho tài khoản.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/50 py-1.5">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span className="text-[12.5px] font-medium">{value}</span>
    </div>
  );
}
