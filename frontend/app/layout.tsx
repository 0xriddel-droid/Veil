import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "Private Voting App",
  description: "Vote privately on Solana",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ backgroundColor: "#030712", color: "white", minHeight: "100vh" }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}