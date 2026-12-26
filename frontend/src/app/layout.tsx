import type { Metadata } from "next";
import { Alexandria, Figtree } from "next/font/google";
import { Toaster } from "react-hot-toast";
import Backdrop from "@/components/Backdrop";
import "./globals.css";

// Alexandria draws Latin and Arabic as one family, so "Maktaba" and "مكتبة" match.
const display = Alexandria({ subsets: ["latin", "arabic"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin", "latin-ext"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Maktaba: your reading life, on one shelf",
  description: "Track what you read, ask an AI about any book, and read along with friends.",
  metadataBase: new URL("https://maktaba-phi.vercel.app"),
  openGraph: {
    title: "Maktaba: your reading life, on one shelf",
    description: "Track what you read, ask an AI about any book, and read along with friends.",
    siteName: "Maktaba",
    images: ["/logo.png"],
    type: "website",
  },
  icons: { icon: "/logo.png", apple: "/logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Backdrop />
        {children}
        <Toaster
          position="bottom-right"
          containerStyle={{ bottom: 84 }}
          toastOptions={{
            style: { background: "#1A1A2E", color: "#F3F2FA", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 10, fontSize: 15 },
            success: { iconTheme: { primary: "#10B981", secondary: "white" } },
            error: { iconTheme: { primary: "#EF4444", secondary: "white" } },
          }}
        />
      </body>
    </html>
  );
}
