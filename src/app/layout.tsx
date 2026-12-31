import type { Metadata, Viewport } from "next";
import { Alexandria, IBM_Plex_Sans_Arabic, Inter, Space_Grotesk } from "next/font/google";
import { cookies } from "next/headers";
import { AppProviders } from "@/components/providers/app-providers";
import type { Locale, ThemeMode } from "@/types/database";
import "./globals.css";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-alexandria",
  display: "swap",
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-arabic",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MISSION 30 — 30 يوماً. كل مهمة. مهمة واحدة.",
    template: "%s | MISSION 30",
  },
  description:
    "منصة تعليمية متكاملة لتحويل جدول المراجعة الـ 30 يوماً إلى مهام تفاعلية مرنة للطالب وولي الأمر والإدارة.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MISSION 30",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#14213D" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1120" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get("m30_locale")?.value;
  const themeCookie = cookieStore.get("m30_theme")?.value;
  const initialLocale: Locale = localeCookie === "en" ? "en" : "ar";
  const initialTheme: ThemeMode =
    themeCookie === "dark" || themeCookie === "system" ? themeCookie : "light";
  const dir = initialLocale === "en" ? "ltr" : "rtl";

  return (
    <html
      lang={initialLocale}
      dir={dir}
      suppressHydrationWarning
      className={`${alexandria.variable} ${ibmPlexArabic.variable} ${inter.variable} ${spaceGrotesk.variable} ${
        initialTheme === "dark" ? "dark" : ""
      }`}
    >
      <body className="min-h-screen antialiased selection:bg-[#FFC83D]/35 selection:text-[#14213D]">
        <AppProviders initialLocale={initialLocale} initialTheme={initialTheme}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
