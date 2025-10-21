import type { Metadata } from 'next';
import { Open_Sans, Raleway } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';

const openSans = Open_Sans({ subsets: ['latin'], variable: '--font-sans' });
const raleway = Raleway({ subsets: ['latin'], variable: '--font-accent' });

export const metadata: Metadata = {
  title: 'Workflows',
  description: 'Modern workflows platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${openSans.variable} ${raleway.variable} antialiased bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#f7f7fb] via-white to-[#f7f7fb]`}
      >
        <main>{children}</main>
        <Toaster />
      </body>
    </html>
  );
}
