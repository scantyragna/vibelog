import type { Metadata } from "next";
import { MotionObserver } from "@/components/platform/motion-observer";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Vibelogue — commerce for independent business",
    template: "%s · Vibelogue",
  },
  description:
    "Build a branded storefront and keep the practical work of running your shop in one place.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <MotionObserver />
      </body>
    </html>
  );
}
