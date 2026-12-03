import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { BetSlipProvider } from "@/components/bet-slip/BetSlipContext";
import { AppShell } from "@/components/layout/AppShell";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "OXEBET | SUA JOGADA. SUA EMOÇÃO.",
  description:
    "Plataforma esportiva proprietária OXEBET. Esportes ao vivo, cotações, estatísticas e simulação segura em ambiente demonstrativo.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/oxebet-icon.svg",
    apple: "/icons/oxebet-icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#090B10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${jakarta.variable} ${jetbrains.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#090B10] text-white">
        <BetSlipProvider>
          <AppShell>{children}</AppShell>
        </BetSlipProvider>
      </body>
    </html>
  );
}
