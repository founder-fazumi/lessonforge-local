import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "lessonforge-local",
  description:
    "Local-first teacher tool for turning lesson-page photos into editable lesson plans, classroom slides, and worksheets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
