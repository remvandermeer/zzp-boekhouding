import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import AuthWrapper from '@/components/AuthWrapper'
import AppLayout from '@/components/AppLayout'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ZZP Boekhouding',
  description: 'Eenvoudige boekhouding voor ZZP\'ers',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="nl">
      <body className={inter.className}>
        <AuthWrapper>
          <AppLayout>
            {children}
          </AppLayout>
        </AuthWrapper>
      </body>
    </html>
  )
}
