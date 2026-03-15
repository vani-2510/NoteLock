import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NoteLock - Secure Password & Notes",
  description: "Zero-Knowledge password and secure note manager.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <main className="min-h-screen flex flex-col">
          {children}
        </main>
      </body>
    </html>
  );
}
