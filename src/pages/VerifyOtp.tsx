import { useState, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authService } from '@/services/authService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { AxiosError } from 'axios'

export default function VerifyOtp() {
  const [searchParams] = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [resending, setResending] = useState(false)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (otp.length !== 6) return
    setError('')
    setSubmitted(true)
    try {
      const { resetToken } = await authService.verifyOtp(email, otp)
      navigate('/reset-password', { state: { resetToken } })
    } catch (err) {
      setSubmitted(false)
      const message =
        err instanceof AxiosError && err.response?.data?.message
          ? err.response.data.message
          : 'Invalid or expired code. Please try again.'
      setError(message)
    }
  }

  const handleResend = async () => {
    setResending(true)
    setError('')
    try {
      await authService.forgotPassword(email)
      setOtp('')
      setError('A new code has been sent.')
      inputRef.current?.focus()
    } catch {
      setError('Failed to resend code.')
    } finally {
      setResending(false)
    }
  }

  if (!email) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="py-8 text-center space-y-4">
            <p className="text-muted-foreground">No email provided.</p>
            <Link to="/forgot-password" className="text-sm text-brand-green hover:underline">
              Start again
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-brand-green">Verify Code</CardTitle>
          <p className="text-sm text-muted-foreground">
            Enter the 6-digit code sent to<br />
            <span className="font-medium text-foreground">{email}</span>
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otp">Verification code</Label>
              <Input
                ref={inputRef}
                id="otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center text-lg tracking-[0.5em] font-mono"
                placeholder="000000"
                required
              />
            </div>
            {error && (
              <p className={`text-sm ${error.startsWith('A new code') ? 'text-brand-green' : 'text-destructive'}`}>
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={submitted || otp.length !== 6}>
              {submitted ? <><Loader2 className="mr-2 size-4 animate-spin" /> Verifying...</> : 'Verify code'}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <Link to="/login" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors">
                <ArrowLeft className="size-3" /> Back
              </Link>
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors disabled:opacity-50"
              >
                {resending ? 'Sending...' : 'Resend code'}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
