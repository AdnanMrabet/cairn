import type { Metadata } from 'next';
import { Cardo, Mulish, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { WalletProvider } from '@/hooks/useWallet';
import { ToastProvider } from '@/components/Toasts';

const cardo = Cardo({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-cardo',
  display: 'swap',
});

const mulish = Mulish({
  subsets: ['latin'],
  variable: '--font-mulish',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'cairn, the on-chain monument architect',
  description:
    'Describe a tribute and an Architect AI designs a buildable parametric monument that is raised in a live three.js plaza. Settled on GenLayer, anchored on the monument height in meters.',
  openGraph: {
    title: 'cairn, the on-chain monument architect',
    description:
      'An Architect AI turns a tribute into a buildable monument, raised live in a dark plaza on GenLayer.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cardo.variable} ${mulish.variable} ${jetbrains.variable}`}>
      <body>
        <WalletProvider>
          <ToastProvider>{children}</ToastProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
