import type { Metadata } from "next";
import "./globals.css";
import "./account/account.css";

export const metadata: Metadata = {
  title: "The Vaishnavi Hotels | Luxury Hotels in Deoghar & Buxar",
  description: "Experience comfort, elegance and exceptional hospitality at The Vaishnavi Hotels in Deoghar and Buxar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
