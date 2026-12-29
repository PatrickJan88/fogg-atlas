import { LanguageProvider } from "./Language";
import { framework } from "../lib/framework";
import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
export const metadata: Metadata = {
  title: framework.name + " — Research workspace",
  description: "An expedition workspace for research across disciplines",
  icons: { icon: "/logo.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
