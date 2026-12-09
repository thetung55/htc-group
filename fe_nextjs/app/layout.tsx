import type { Metadata } from "next";
import {
  Be_Vietnam_Pro,
  Cormorant_Garamond,
  DM_Sans,
  Inter,
  JetBrains_Mono,
  Montserrat,
  Noto_Sans,
  Plus_Jakarta_Sans,
  Roboto,
} from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import { company, SITE_URL } from "@/lib/site-config";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

// Supported Vietnamese-capable public site fonts (Step 4)
const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "700"],
});

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const siteFontVariables = [
  roboto.variable,
  beVietnamPro.variable,
  inter.variable,
  notoSans.variable,
  montserrat.variable,
  plusJakartaSans.variable,
].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: company.name, template: `%s – ${company.name}` },
  openGraph: { siteName: company.name, locale: "vi_VN", type: "website" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${siteFontVariables} ${cormorant.variable} ${dmSans.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--surface)",
              color: "var(--chalk)",
              border: "1px solid var(--rim)",
              borderRadius: "0",
              fontFamily: "var(--font-dm-sans)",
              fontSize: "13px",
            },
            success: {
              iconTheme: { primary: "var(--gold)", secondary: "var(--void)" },
            },
            error: {
              iconTheme: { primary: "var(--danger)", secondary: "var(--void)" },
            },
          }}
        />
      </body>
    </html>
  );
}
