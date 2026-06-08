import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AxiosError } from 'axios'

const REASON_MESSAGES: Record<string, string> = {
  session_expired: 'Session expired. Please sign in again.',
  network_error: 'A network error occurred. Please try again.',
  forbidden: 'Access denied.',
  password_reset: 'Password reset successful. Please sign in.',
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [redirectError] = useState(() => {
    const reason = searchParams.get('reason')
    return reason ? REASON_MESSAGES[reason] ?? `Login failed: ${reason}` : ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    console.log('[LoginPage] Form submitted:', email)
    try {
      await login(email, password, 'AGENT')
      console.log('[LoginPage] Redirecting to /')
      navigate('/')
    } catch (err) {
      console.error('[LoginPage] Login error:', err)
      if (err instanceof AxiosError && err.response?.status === 403) {
        setError('This portal is for agents only.')
      } else if (err instanceof AxiosError && err.response?.status === 401) {
        setError('Invalid email or password.')
      } else if (err instanceof AxiosError && err.response?.data?.message) {
        setError(err.response.data.message)
      } else {
        setError('Invalid email or password.')
      }
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-brand-green">Bee Portal</CardTitle>
          <p className="text-sm text-muted-foreground">Agent sign in</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {redirectError && <p className="text-sm text-destructive">{redirectError}</p>}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full">Sign in</Button>
            <p className="text-center text-sm">
              <Link to="/forgot-password" className="text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors">
                Forgot password?
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
