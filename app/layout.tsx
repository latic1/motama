import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const logoSerif = Cormorant_Garamond({
  variable: "--font-logo-serif",
  subsets: ["latin"],
  weight: ["500"],
});

export const metadata: Metadata = {
  // Public address, used to build full links for social preview images.
  // TODO: change to the shop's real domain before launch, or previews will point here.
  metadataBase: new URL("https://motama.vercel.app"),
  title: "Mottama - Online Shopping",
  description: "Fashion made from cloth handwoven by women in northern Ghana.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${logoSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
