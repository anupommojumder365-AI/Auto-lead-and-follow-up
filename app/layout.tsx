import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Advance B2B Lead and Follow-up System",
  description: "Advanced B2B lead generation, follow-up and workflow control",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
