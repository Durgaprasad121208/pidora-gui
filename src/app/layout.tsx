import type { Metadata } from 'next';
import '@/styles/globals.css';
import { ThemeProvider } from '@/providers/theme/ThemeProvider';
import { MainLayout } from '@/components/layout/MainLayout';

export const metadata: Metadata = {
  title: 'PIDORA Studio',
  description: 'P&ID to WinCC / Movicon HMI screens, with an AI designer',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className="dark" suppressHydrationWarning>
      <body className="dark-theme" suppressHydrationWarning>
        <ThemeProvider defaultMode="dark">
          <MainLayout>{children}</MainLayout>
        </ThemeProvider>
      </body>
    </html>
  );
}
