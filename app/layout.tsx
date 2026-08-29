import type { Metadata } from "next";
import "./globals.css";
import "reactflow/dist/style.css";

export const metadata: Metadata = {
  title: "AI Decision Flow",
  description: "Visual AI workflow builder — nodes decide YES or NO, Inngest runs the walk.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="h-screen w-screen overflow-hidden antialiased">{children}</body>
    </html>
  );
}
