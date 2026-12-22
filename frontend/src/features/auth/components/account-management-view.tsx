"use client";

import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Loader2, Lock, LockOpen, Plus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { accountApi } from "@/features/auth/api";
import type { AccountRole, AccountView } from "@/features/auth/types";
import { ApiError } from "@/lib/api/problem";
import { formatDateTime } from "@/lib/format";
import { useAuth } from "@/components/providers/auth-provider";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { DataTable } from "@/components/shared/data-table";
import { Alert } from "@/components/shared/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const accountSchema = z.object({
  username: z.string().trim().min(1, "Vui lòng nhập tên đăng nhập").max(100),
  displayName: z.string().trim().min(1, "Vui lòng nhập họ tên").max(200),
  email: z.string().trim().email("Email không hợp lệ").or(z.literal("")),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100),
  roleCode: z.string().min(1, "Vui lòng chọn vai trò"),
});

type AccountValues = z.infer<typeof accountSchema>;

export function AccountManagementView() {
  const { can, user } = useAuth();
  const [accounts, setAccounts] = useState<AccountView[]>();
  const [roles, setRoles] = useState<AccountRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [lockingId, setLockingId] = useState<string | null>(null);

  const form = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: { username: "", displayName: "", email: "", password: "", roleCode: "" },
  });

  async function load() {
    setLoading(true);
    setLoadError(null);
    try {
      const [accountList, roleList] = await Promise.all([accountApi.list(), accountApi.roles()]);
      setAccounts(accountList);
      setRoles(roleList);
    } catch (caught) {
      setLoadError(caught instanceof ApiError ? caught.message : "Không tải được danh sách tài khoản");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (can("admin.user")) void load();
    else setLoading(false);
  }, [can]);

  const columns = useMemo(
    () => [
      {
        id: "account",
        header: "Nhân viên",
        cell: (account: AccountView) => (
          <div>
            <p className="font-medium text-foreground">{account.displayName}</p>
            <p className="text-[11px] text-muted-foreground">@{account.username}</p>
          </div>
        ),
      },
      {
        id: "email",
        header: "Email",
        cell: (account: AccountView) => account.email || "—",
      },
      {
        id: "roles",
        header: "Vai trò",
        cell: (account: AccountView) => (
          <div className="flex flex-wrap gap-1">
            {account.roles.map((role) => (
              <Badge key={role} variant="info">
                {roles.find((item) => item.code === role)?.name ?? role}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "logins",
        header: "Đăng nhập",
        cell: (account: AccountView) => (
          <div>
            <p className="font-medium tabular-nums text-foreground">
              {account.loginCount.toLocaleString("vi-VN")} lần
            </p>
            <p className="text-[11px] text-muted-foreground">
              {account.lastLoginAt ? formatDateTime(account.lastLoginAt) : "Chưa đăng nhập"}
            </p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Trạng thái",
        cell: (account: AccountView) => {
          if (account.pendingApproval) {
            return <Badge variant="warning">Chờ duyệt</Badge>;
          }
          return (
            <Badge variant={account.active ? "success" : "destructive"}>
              {account.active ? "Đang hoạt động" : "Đã khóa"}
            </Badge>
          );
        },
      },
      {
        id: "actions",
        header: "",
        cell: (account: AccountView) => {
          if (account.pendingApproval) {
            return (
              <Button
                size="sm"
                variant="outline"
                disabled={approvingId === account.id}
                onClick={() => void onApprove(account)}
              >
                {approvingId === account.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
                Duyệt
              </Button>
            );
          }
          if (account.active) {
            if (account.id === user?.id) return null;
            return (
              <Button
                size="sm"
                variant="outline"
                disabled={lockingId === account.id}
                onClick={() => void onToggleLock(account, true)}
              >
                {lockingId === account.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Lock className="size-4" />
                )}
                Khóa
              </Button>
            );
          }
          return (
            <Button
              size="sm"
              variant="outline"
              disabled={lockingId === account.id}
              onClick={() => void onToggleLock(account, false)}
            >
              {lockingId === account.id ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LockOpen className="size-4" />
              )}
              Mở khóa
            </Button>
          );
        },
      },
    ],
    [roles, approvingId, lockingId, user],
  );

  async function onApprove(account: AccountView) {
    setApprovingId(account.id);
    try {
      await accountApi.approve(account.id);
      toast.success(`Đã duyệt tài khoản @${account.username}`);
      await load();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Không thể duyệt tài khoản");
    } finally {
      setApprovingId(null);
    }
  }

  async function onToggleLock(account: AccountView, lock: boolean) {
    setLockingId(account.id);
    try {
      await (lock ? accountApi.lock(account.id) : accountApi.unlock(account.id));
      toast.success(lock ? `Đã khóa tài khoản @${account.username}` : `Đã mở khóa tài khoản @${account.username}`);
      await load();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Không thể thay đổi trạng thái tài khoản");
    } finally {
      setLockingId(null);
    }
  }

  async function onCreate(values: AccountValues) {
    setCreateError(null);
    try {
      await accountApi.create({
        username: values.username,
        displayName: values.displayName,
        email: values.email || undefined,
        password: values.password,
        roleCodes: [values.roleCode],
      });
      toast.success("Đã tạo tài khoản nhân viên");
      form.reset();
      setDialogOpen(false);
      await load();
    } catch (caught) {
      setCreateError(caught instanceof ApiError ? caught.message : "Không thể tạo tài khoản");
    }
  }

  if (!can("admin.user")) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Hệ thống" title="Quản lý tài khoản" />
        <Alert tone="danger">Bạn không có quyền quản trị tài khoản.</Alert>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Hệ thống"
        title="Quản lý tài khoản"
        description="Tạo và theo dõi tài khoản nhân viên thuộc chi nhánh hiện tại."
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" />
                Tạo tài khoản
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={form.handleSubmit(onCreate)} className="space-y-5">
                <DialogHeader>
                  <DialogTitle>Tạo tài khoản nhân viên</DialogTitle>
                  <DialogDescription>
                    Tài khoản mới sẽ thuộc chi nhánh hiện tại và nhận vai trò đã chọn.
                  </DialogDescription>
                </DialogHeader>

                {createError ? <Alert tone="danger">{createError}</Alert> : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Tên đăng nhập" error={form.formState.errors.username?.message}>
                    <Input autoComplete="off" {...form.register("username")} />
                  </Field>
                  <Field label="Họ tên" error={form.formState.errors.displayName?.message}>
                    <Input autoComplete="name" {...form.register("displayName")} />
                  </Field>
                  <Field label="Email" error={form.formState.errors.email?.message}>
                    <Input type="email" autoComplete="email" {...form.register("email")} />
                  </Field>
                  <Field label="Mật khẩu" error={form.formState.errors.password?.message}>
                    <Input type="password" autoComplete="new-password" {...form.register("password")} />
                  </Field>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Vai trò nhân viên</Label>
                    <Controller
                      control={form.control}
                      name="roleCode"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn vai trò" />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map((role) => (
                              <SelectItem key={role.code} value={role.code}>
                                {role.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {form.formState.errors.roleCode ? (
                      <p className="text-xs text-red-600">
                        {form.formState.errors.roleCode.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Huỷ
                  </Button>
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <UserPlus className="size-4" />
                    )}
                    Tạo tài khoản
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Danh sách tài khoản</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {loading ? (
            <LoadingPanel label="Đang tải tài khoản…" />
          ) : loadError ? (
            <ErrorState message={loadError} onRetry={() => void load()} />
          ) : (
            <DataTable
              columns={columns}
              rows={accounts}
              getRowKey={(account) => account.id}
              emptyTitle="Chưa có tài khoản nhân viên"
              emptyDescription="Tạo tài khoản đầu tiên để nhân viên đăng nhập hệ thống."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
