import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; expired?: string }>;
}) {
  const params = await searchParams;
  return (
    <LoginForm
      expired={params.expired === "1"}
      nextPath={typeof params.next === "string" ? params.next : undefined}
    />
  );
}
