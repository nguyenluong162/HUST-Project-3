import type { Metadata } from "next";
import { Be_Vietnam_Pro, Chakra_Petch } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const sans = Be_Vietnam_Pro({
  variable: "--font-sans-vn",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
});

const display = Chakra_Petch({
  variable: "--font-display-vn",
  subsets: ["vietnamese", "latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Gia sư AI – Toán",
  description: "Gia sư Toán lớp 1–12 theo SGK Kết nối tri thức",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
