import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { Background } from "@/components/Background";
import { Shell } from "@/components/Shell";
import { StoreProvider } from "@/components/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "État de Congé — Kyntus Network Morocco Branch",
  description: "Gestion intelligente des congés, calcul automatique des droits et tableau de bord analytique.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <Background />
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
        <Toaster
          theme="light"
          position="bottom-right"
          richColors
          toastOptions={{
            className: "glass-strong !rounded-2xl !border-blue-100 !shadow-[0_18px_40px_-18px_rgba(11,31,92,0.35)]",
          }}
        />
      </body>
    </html>
  );
}
