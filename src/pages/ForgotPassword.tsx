import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authService } from '@/services/authService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitted(true)
    try {
      await authService.forgotPassword(email)
      navigate(`/verify-otp?email=${encodeURIComponent(email)}`)
    } catch (err) {
      setSubmitted(false)
      const axiosErr = err as { response?: { data?: { message?: string } } } | undefined
      const message = axiosErr?.response?.data?.message ?? 'Failed to send reset code. Please try again.'
      setError(message)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-brand-green">Reset Password</CardTitle>
          <p className="text-sm text-muted-foreground">Enter your email to receive a reset code</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={submitted}>
              {submitted ? <><Loader2 className="mr-2 size-4 animate-spin" /> Sending...</> : 'Send reset code'}
            </Button>
            <p className="text-center text-sm">
              <Link to="/login" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors">
                <ArrowLeft className="size-3" /> Back to sign in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
