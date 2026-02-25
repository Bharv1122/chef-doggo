import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { Header } from '@/components/header';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Chef Doggo - Turn Kibble into Cuisine',
  description: 'Transform commercial dog kibble into personalized homemade recipes backed by veterinary nutrition science and AAFCO standards.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
  },
  openGraph: {
    title: 'Chef Doggo - Turn Kibble into Cuisine',
    description: 'Transform commercial dog kibble into personalized homemade recipes backed by veterinary nutrition science.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src="https://apps.abacus.ai/chatllm/appllm-lib.js"></script>
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <Providers>
          <Header />
          <main>{children}</main>
          <Toaster />
        </Providers>
        {/* Chef Doggo Chat Widget */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                if (typeof window !== 'undefined' && window.AbacusChat) {
                  window.AbacusChat.init({
                    chatbotId: 'chef-doggo-assistant',
                    title: 'Chef Doggo',
                    subtitle: 'Your canine cuisine expert 🐕',
                    primaryColor: '#F97316',
                    position: 'bottom-right',
                    welcomeMessage: 'Woof! 🐕 I\\'m Chef Doggo! Ask me anything about dog nutrition, recipes, or ingredient substitutes!',
                  });
                } else {
                  window.addEventListener('load', function() {
                    if (window.AbacusChat) {
                      window.AbacusChat.init({
                        chatbotId: 'chef-doggo-assistant',
                        title: 'Chef Doggo',
                        subtitle: 'Your canine cuisine expert 🐕',
                        primaryColor: '#F97316',
                        position: 'bottom-right',
                        welcomeMessage: 'Woof! 🐕 I\\'m Chef Doggo! Ask me anything about dog nutrition, recipes, or ingredient substitutes!',
                      });
                    }
                  });
                }
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}