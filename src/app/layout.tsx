import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { Providers } from '@/shared/providers/providers';
import '@/styles/globals.css';

const geist = Geist({
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Orbita ERP - Sistema de Gestão Escolar',
  description: 'Sistema ERP modular para gestão escolar',
};

// Aplica o tema guardado antes da primeira pintura (evita o "flash" do tema claro)
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-MZ" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={geist.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
