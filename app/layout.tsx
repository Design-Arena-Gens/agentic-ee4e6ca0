import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Glass Apple ASMR",
  description:
    "A 15-second ASMR experience capturing the meticulous slicing of a glass apple with immersive audio",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
