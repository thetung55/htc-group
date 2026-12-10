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
import "@/app/globals.css";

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

// Supported Vietnamese-capable public site fonts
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

export const rootFontClassName = [
  roboto.variable,
  beVietnamPro.variable,
  inter.variable,
  notoSans.variable,
  montserrat.variable,
  plusJakartaSans.variable,
  cormorant.variable,
  dmSans.variable,
  jetbrains.variable,
].join(" ");

export function RootShell({
  lang = "vi",
  children,
}: {
  lang?: "vi" | "en";
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} className={`${rootFontClassName} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--surface)",
              color: "var(--chalk)",
              border: "1px solid var(--rim-hi)",
              borderRadius: "10px",
              fontFamily: "var(--font-be-vietnam-pro), 'Be Vietnam Pro', system-ui, sans-serif",
              fontSize: "13px",
              boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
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
