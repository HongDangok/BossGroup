import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Providers } from "@/components/providers/providers";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "BOSSGroup · Bóc tách nhôm kính",
    template: "%s · BOSSGroup",
  },
  description:
    "Hệ thống bóc tách, báo giá và quản lý sản xuất cửa nhôm kính BOSSGroup: Xingfa, BWD, TJ, vát cạnh.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
