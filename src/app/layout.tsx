import type { Metadata } from 'next'
import { Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import { AgentSessionProvider } from '@/context/AgentSessionContext'
import { ToastHost } from '@/components/ToastHost'
import './globals.css'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
})

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bricolage-grotesque',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'FENDOL Refer & Earn — Agent Referral Platform',
  description:
    'Recommend FENDOL fresh and processed fish to people you know. Earn transparent commissions on every verified online and walk-in purchase.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${bricolageGrotesque.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased">
        <AgentSessionProvider>
          {children}
          <ToastHost />
        </AgentSessionProvider>
      </body>
    </html>
  )
}
