import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Silicon Valley Crypto Matcher - Discover Your Character Match',
  description:
    'Discover which Silicon Valley character matches your crypto Twitter personality. AI-powered analysis of your tweet patterns and personality traits.',
  keywords: [
    'Silicon Valley',
    'crypto',
    'Twitter',
    'personality',
    'AI',
    'character match',
  ],
  authors: [{ name: 'Silicon Valley Crypto Matcher' }],
  openGraph: {
    title: 'Silicon Valley Crypto Matcher',
    description:
      'Discover which Silicon Valley character matches your crypto Twitter personality',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Silicon Valley Crypto Matcher',
    description:
      'Discover which Silicon Valley character matches your crypto Twitter personality',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
