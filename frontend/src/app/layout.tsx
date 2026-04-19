import type { Metadata, Viewport } from 'next';
import './globals.css';
import AppShell from '@/components/AppShell/AppShell';

export const metadata: Metadata = {
  title: 'Assinatura — Design Studio',
  description: 'Plataforma interna de criação e gestão de designs para redes sociais.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
