import { Suspense } from 'react'
import { getDefaultUsername } from '@/lib/auth'
import LoginForm from '@/components/LoginForm'

export const metadata = {
  title: 'Sign In | Altruisty Document Studio',
  description: 'Secure admin sign-in for Altruisty Offer Letter & Certificate Studio',
}

export default function LoginPage() {
  const defaultUsername = getDefaultUsername()

  return (
    <Suspense fallback={<div className="min-h-screen bg-login-mesh" />}>
      <LoginForm defaultUsername={defaultUsername} />
    </Suspense>
  )
}
