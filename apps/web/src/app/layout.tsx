import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Personal & Family Vault | Encrypted Web Portal',
  description:
    'Encrypted Personal & Family Management Portal — Clothes, Accessories, Innerwear, Footwear, IDs, Health, Motors, Grocery, Tour & Education.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
