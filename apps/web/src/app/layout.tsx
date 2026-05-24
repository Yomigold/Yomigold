import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const inter = Inter({ subsets: ['latin'], display: 'swap' })

export const metadata: Metadata = {
  title: {
    default: 'SURF LOGISTICS — Move Anything. Anywhere.',
    template: '%s | SURF LOGISTICS',
  },
  description: 'Nigeria\'s premier freight and dispatch marketplace. Bike, van, truck — negotiate your price and move anything across Lagos and beyond.',
  keywords: ['logistics', 'Nigeria', 'Lagos', 'freight', 'delivery', 'dispatch', 'truck', 'motorcycle'],
  authors: [{ name: 'SURF LOGISTICS' }],
  openGraph: {
    title: 'SURF LOGISTICS',
    description: 'Move Anything. Anywhere.',
    type: 'website',
    locale: 'en_NG',
  },
  robots: 'index, follow',
  themeColor: '#1d4ed8',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#1d4ed8',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
      </head>
      <body className={`${inter.className} bg-surface text-slate-900 antialiased`}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { background: '#0f172a', color: '#fff', fontSize: '14px', borderRadius: '10px' },
            success: { iconTheme: { primary: '#16a34a', secondary: '#fff' } },
            error: { iconTheme: { primary: '#dc2626', secondary: '#fff' } },
          }}
        />
      </body>
    </html>
  )
}
