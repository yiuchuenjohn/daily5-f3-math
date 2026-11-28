import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daily5 F.3 Math Portal",
  description:
    "Daily 5 Mathematics Practice & Teacher Analytics Portal for Hong Kong Form 3 EMI Students",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
