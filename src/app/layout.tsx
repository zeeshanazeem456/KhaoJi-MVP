import type { Metadata, Viewport } from "next";
import "@fontsource/google-sans/latin-400.css";
import "@fontsource/google-sans/latin-500.css";
import "@fontsource/google-sans/latin-600.css";
import "@fontsource/google-sans/latin-700.css";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "KhaoJi — Mangwao Te Khao!",
  description: "Food delivery across Islamabad and Rawalpindi",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, title: "KhaoJi", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#D90A1E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Runs before the first paint, so the splash only shows once per visit. */
const SPLASH_ONCE = `try{var s=sessionStorage;if(s.getItem("khaoji-splash"))document.documentElement.dataset.splash="seen";else s.setItem("khaoji-splash","1")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_ONCE }} />
        <ToastProvider>{children}</ToastProvider>
        <RegisterSW />
      </body>
    </html>
  );
}
