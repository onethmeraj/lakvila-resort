import type { Metadata, Viewport } from "next";
import "@fontsource/caprasimo/latin-400.css";
import "@fontsource-variable/outfit/index.css";
import "@fontsource/abhaya-libre/sinhala-800.css";
import "@fontsource/noto-serif-tamil/tamil-600.css";
import "./globals.css";
import { Tracking } from "@/components/Tracking";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, title: site.title, description: site.description, url: site.url },
  twitter: { card: "summary_large_image", title: site.name, description: site.description },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fdf5e4" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={site.locale}>
      <body>
        {children}
        <Tracking />
      </body>
    </html>
  );
}
