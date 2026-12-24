import type { Metadata } from "next";
import "./globals.css";
import { AppDataProvider } from "@/hooks/use-app-data";
import { ThemeProvider } from "@/hooks/use-theme";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "Stash — Personal project manager",
  description: "A calm workspace for your projects, tasks, and things you learn.",
  icons: {
    icon: "/imgs/stash.ico",
    apple: "/imgs/stash-icon.png"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AppDataProvider>
            <AppShell>{children}</AppShell>
          </AppDataProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
