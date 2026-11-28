import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Lead Desk · Operations",
  description: "Lead operations and workflow control",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
