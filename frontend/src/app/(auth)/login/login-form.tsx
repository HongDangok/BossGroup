"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
  UserPlus,
} from "lucide-react";
import { authApi } from "@/features/auth/api";
import { ApiError } from "@/lib/api/problem";
import { homePath } from "@/lib/auth/roles";
import { BrandMark } from "@/components/layout/brand-mark";
import { Alert } from "@/components/shared/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  remember: z.boolean(),
});

const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, "Tên đăng nhập tối thiểu 3 ký tự")
      .max(100)
      .regex(/^[a-zA-Z0-9._-]+$/, "Chỉ dùng chữ, số, dấu chấm, gạch dưới"),
    displayName: z.string().trim().min(1, "Vui lòng nhập họ tên").max(200),
    email: z.string().trim().email("Email không hợp lệ").or(z.literal("")),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  });

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

const HIGHLIGHTS = [
  { value: "3 hệ chính", label: "Xingfa · BWD · TJ và hệ vát cạnh" },
  { value: "5 loại", label: "Cửa đi, cửa sổ và 3 nhóm vách" },
  { value: "Metadata", label: "Công thức cấu hình, không hard-code" },
];

export function LoginForm({ expired, nextPath }: { expired?: boolean; nextPath?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredMessage, setRegisteredMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "", remember: true },
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", displayName: "", email: "", password: "", confirmPassword: "" },
  });

  function switchMode(target: "login" | "register") {
    setError(null);
    setRegisteredMessage(null);
    setShowPassword(false);
    setMode(target);
  }

  async function onLogin(values: LoginValues) {
    setError(null);
    try {
      const result = await authApi.login(values);
      const target =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : homePath(result.user);
      toast.success(`Chào ${result.user.displayName}`);
      router.replace(target);
      router.refresh();
    } catch (caught) {
      const message =
        caught instanceof ApiError
          ? caught.status === 502
            ? "Không kết nối được máy chủ nghiệp vụ. Vui lòng thử lại sau."
            : caught.message
          : "Không thể đăng nhập. Vui lòng thử lại.";
      setError(message);
    }
  }

  async function onRegister(values: RegisterValues) {
    setError(null);
    try {
      const result = await authApi.register({
        username: values.username,
        displayName: values.displayName,
        email: values.email || undefined,
        password: values.password,
      });
      registerForm.reset();
      setRegisteredMessage(result.message);
      setMode("login");
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Không thể đăng ký. Vui lòng thử lại.",
      );
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-sheen p-10 text-white lg:flex xl:p-14">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -left-24 bottom-10 size-72 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 size-80 rounded-full bg-gold-400/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <BrandMark className="size-11" />
          <div>
            <p className="text-base font-semibold tracking-tight">BOSSGroup</p>
            <p className="text-xs text-slate-400">Aluminium &amp; Glass Operations</p>
          </div>
        </div>

        <div className="relative max-w-xl space-y-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
            Hệ thống vận hành nội bộ
          </p>
          <h1 className="text-[40px] font-semibold leading-[1.12] tracking-tight xl:text-[46px]">
            Bóc tách chuẩn.
            <br />
            Báo giá nhanh.
            <br />
            <span className="text-gradient-gold">Sản xuất liền mạch.</span>
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            Từ kích thước và kiểu mở, hệ thống tự sinh BOM thanh nhôm, kính, phụ kiện và báo
            giá theo bảng giá hiệu lực — mỗi con số truy vết được về công thức gốc.
          </p>

          <div className="grid max-w-lg grid-cols-3 gap-3">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.value}
                className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 backdrop-blur-sm"
              >
                <p className="text-sm font-semibold text-white">{item.value}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="size-3.5 text-gold-300" />
          Multi-tenant · Row-Level Security · Audit log bất biến
        </div>

        <div className="pointer-events-none absolute -right-20 top-28 hidden h-[380px] w-[300px] rotate-6 rounded-[28px] border border-white/10 bg-white/[0.035] p-3 backdrop-blur-sm xl:block">
          <div className="grid h-full grid-cols-2 grid-rows-3 gap-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="rounded-lg border border-white/10 bg-gradient-to-br from-white/[0.12] via-white/[0.03] to-transparent"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="relative flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-900 via-brand-500 to-gold-400 lg:hidden" />
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandMark />
            <div>
              <p className="text-sm font-semibold tracking-tight text-brand-950">BOSSGroup</p>
              <p className="text-[11px] text-muted-foreground">Bóc tách nhôm kính</p>
            </div>
          </div>

          {mode === "login" ? (
            <>
              <p className="eyebrow">BOSSGroup Portal</p>
              <h2 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-brand-950">
                Đăng nhập hệ thống
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Sử dụng tài khoản nội bộ hoặc tài khoản đại lý được BOSSGroup cấp.
              </p>

              {expired ? (
                <Alert tone="warning" className="mt-6">
                  Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.
                </Alert>
              ) : null}

              {registeredMessage ? (
                <Alert tone="success" className="mt-6">
                  {registeredMessage}
                </Alert>
              ) : null}

              {error ? (
                <Alert tone="danger" className="mt-6">
                  {error}
                </Alert>
              ) : null}

              <form onSubmit={handleSubmit(onLogin)} className="mt-7 space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="username">Tên đăng nhập</Label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="username"
                      autoComplete="username"
                      autoFocus
                      placeholder="admin"
                      className="h-11 pl-10"
                      aria-invalid={Boolean(errors.username)}
                      {...register("username")}
                    />
                  </div>
                  {errors.username ? (
                    <p className="text-xs text-red-600">{errors.username.message}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mật khẩu</Label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="h-11 pl-10 pr-11"
                      aria-invalid={Boolean(errors.password)}
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="focus-ring absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {errors.password ? (
                    <p className="text-xs text-red-600">{errors.password.message}</p>
                  ) : null}
                </div>

                <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
                  <input
                    type="checkbox"
                    className="size-4 rounded border-border accent-brand-700"
                    {...register("remember")}
                  />
                  Ghi nhớ đăng nhập trên thiết bị này
                </label>

                <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Đang đăng nhập…
                    </>
                  ) : (
                    <>
                      Đăng nhập
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-5 border-t border-border/70 pt-5 text-center">
                <p className="text-[13px] text-muted-foreground">Chưa có tài khoản?</p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2 w-full"
                  onClick={() => switchMode("register")}
                >
                  <UserPlus className="size-4" />
                  Đăng ký tài khoản
                </Button>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Tài khoản tự đăng ký sẽ nhận vai trò Kinh doanh và cần quản trị viên phê duyệt
                  trước khi sử dụng.
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="eyebrow">BOSSGroup Portal</p>
              <h2 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-brand-950">
                Đăng ký tài khoản
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Tài khoản đăng ký mới nhận vai trò <strong>Kinh doanh</strong> và sẽ hoạt động sau
                khi quản trị viên phê duyệt.
              </p>

              {error ? (
                <Alert tone="danger" className="mt-6">
                  {error}
                </Alert>
              ) : null}

              <form
                onSubmit={registerForm.handleSubmit(onRegister)}
                className="mt-7 space-y-4"
                noValidate
              >
                <div className="space-y-2">
                  <Label htmlFor="reg-username">Tên đăng nhập</Label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="reg-username"
                      autoComplete="username"
                      placeholder="nguyenvana"
                      className="h-11 pl-10"
                      aria-invalid={Boolean(registerForm.formState.errors.username)}
                      {...registerForm.register("username")}
                    />
                  </div>
                  {registerForm.formState.errors.username ? (
                    <p className="text-xs text-red-600">
                      {registerForm.formState.errors.username.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-displayName">Họ và tên</Label>
                  <Input
                    id="reg-displayName"
                    autoComplete="name"
                    placeholder="Nguyễn Văn A"
                    aria-invalid={Boolean(registerForm.formState.errors.displayName)}
                    {...registerForm.register("displayName")}
                  />
                  {registerForm.formState.errors.displayName ? (
                    <p className="text-xs text-red-600">
                      {registerForm.formState.errors.displayName.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email (không bắt buộc)</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@congty.vn"
                      className="h-11 pl-10"
                      aria-invalid={Boolean(registerForm.formState.errors.email)}
                      {...registerForm.register("email")}
                    />
                  </div>
                  {registerForm.formState.errors.email ? (
                    <p className="text-xs text-red-600">
                      {registerForm.formState.errors.email.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-password">Mật khẩu</Label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Tối thiểu 8 ký tự"
                      className="h-11 pl-10 pr-11"
                      aria-invalid={Boolean(registerForm.formState.errors.password)}
                      {...registerForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="focus-ring absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {registerForm.formState.errors.password ? (
                    <p className="text-xs text-red-600">
                      {registerForm.formState.errors.password.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-confirmPassword">Nhập lại mật khẩu</Label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="reg-confirmPassword"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="h-11 pl-10"
                      aria-invalid={Boolean(registerForm.formState.errors.confirmPassword)}
                      {...registerForm.register("confirmPassword")}
                    />
                  </div>
                  {registerForm.formState.errors.confirmPassword ? (
                    <p className="text-xs text-red-600">
                      {registerForm.formState.errors.confirmPassword.message}
                    </p>
                  ) : null}
                </div>

                <Button type="submit" size="lg" className="w-full" disabled={registerForm.formState.isSubmitting}>
                  {registerForm.formState.isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Đang đăng ký…
                    </>
                  ) : (
                    <>
                      <UserPlus className="size-4" />
                      Gửi đăng ký
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-5 border-t border-border/70 pt-5 text-center">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => switchMode("login")}
                >
                  <ArrowLeft className="size-4" />
                  Đã có tài khoản? Quay lại đăng nhập
                </Button>
              </div>
            </>
          )}

          <div className="mt-6 flex gap-2 rounded-xl border border-border/80 bg-muted/40 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />
            Phiên làm việc dùng cookie httpOnly, access token 15 phút và refresh token xoay vòng.
            Không lưu token trong localStorage.
          </div>

          <p className="mt-8 text-center text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} BOSSGroup · Hệ thống nội bộ
          </p>
        </div>
      </section>
    </div>
  );
}
