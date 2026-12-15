import type { Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "./components/ThemeProvider";
import { AcademicProvider } from "../context/AcademicContext";
import { ToastProvider } from "../components/toast/ToastContext";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <AcademicProvider>
            <ToastProvider>{children}</ToastProvider>
          </AcademicProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}