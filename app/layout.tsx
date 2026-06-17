import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UNIVERSE · Virtual Livehouse",
  description: "A rooftop virtual livehouse experience above Minato-ku, Tokyo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
