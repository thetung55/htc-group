import { Toaster } from "react-hot-toast";
import "@/app/globals.css";

const GOOGLE_FONTS_STYLESHEET_URL =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Be+Vietnam+Pro:wght@400;500;600;700",
    "family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500;1,600;1,700",
    "family=DM+Sans:wght@300;400;500;600;700",
    "family=Inter:wght@400;500;600;700",
    "family=JetBrains+Mono:wght@400;500;700",
    "family=Montserrat:wght@400;500;600;700",
    "family=Noto+Sans:wght@400;500;600;700",
    "family=Plus+Jakarta+Sans:wght@400;500;600;700",
    "family=Roboto:wght@400;500;700",
    "display=swap",
  ].join("&");

export const rootFontClassName = "";

export function RootShell({
  lang = "vi",
  children,
}: {
  lang?: "vi" | "en";
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} className="h-full antialiased">
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_STYLESHEET_URL} />
      </head>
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
