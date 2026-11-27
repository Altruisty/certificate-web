import './globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata = {
  title: 'Altruisty | Document Generation Suite',
  description: 'Enterprise Offer Letter & Completion Certificate Generator',
  icons: {
    icon: '/Altruisty-logo.png',
    apple: '/Altruisty-logo.png',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-surface text-text-primary antialiased selection:bg-blue-100 selection:text-blue-900">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '12px 18px',
              fontSize: '13.5px',
              fontWeight: '500',
              boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.12), 0 0 0 1px rgba(0,0,0,0.03)',
            },
            success: {
              iconTheme: {
                primary: '#2563eb',
                secondary: '#ffffff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#ffffff',
              },
            },
          }}
        />
      </body>
    </html>
  )
}
