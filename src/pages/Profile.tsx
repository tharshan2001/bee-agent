import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { agentService } from '@/services/agentService'
import type { Agent } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { MapPin, Phone, Percent, Calendar, Shield, Building, TrendingUp, Wallet, Hash, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'

export default function Profile() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const [agent, setAgent] = useState<Agent | null>(null)
  const hasAgentCode = !!user?.agentCode
  const [loading, setLoading] = useState(hasAgentCode)

  useEffect(() => {
    if (!user?.agentCode) return

    agentService.getByCode(user.agentCode)
      .then(setAgent)
      .catch(() => toast.error('Failed to load profile data'))
      .finally(() => setLoading(false))
  }, [user?.agentCode])

  const firstName = user?.firstName ?? ''
  const lastName = user?.lastName ?? ''
  const initials = firstName && lastName
    ? `${firstName[0]}${lastName[0]}`.toUpperCase()
    : 'AG'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Unable to load profile.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Profile</h1>

      <Card>
        <CardHeader className="flex flex-col items-center gap-2">
          <Avatar className="size-16">
            <AvatarFallback className="bg-brand-green text-lg text-white">{initials}</AvatarFallback>
          </Avatar>
          <CardTitle className="text-lg">{firstName} {lastName}</CardTitle>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          {user.agentCode && (
            <Badge variant="outline" className="font-mono text-xs">{user.agentCode}</Badge>
          )}
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <Shield className="size-4 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Role</p>
              <p className="text-sm font-medium capitalize">{user.role.toLowerCase()}</p>
            </div>
          </div>
          <Separator />
          <div className="flex items-center gap-3">
            <Hash className="size-4 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">User ID</p>
              <p className="text-sm font-mono text-xs">{user.userId}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {(agent || user.district) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Personal Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(agent?.district ?? user.district) && (
                <div className="flex items-center gap-3">
                  <MapPin className="size-4 text-muted-foreground shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">District</p>
                    <p className="text-sm font-medium">{agent?.district ?? user.district}</p>
                  </div>
                </div>
              )}
              {(agent?.phoneNumber ?? user.phoneNumber) && (
                <>
                  <Separator />
                  <div className="flex items-center gap-3">
                    <Phone className="size-4 text-muted-foreground shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="text-sm font-medium">{agent?.phoneNumber ?? user.phoneNumber}</p>
                    </div>
                  </div>
                </>
              )}
              {(agent?.addressLine1 ?? user.addressLine1) && (
                <>
                  <Separator />
                  <div className="flex items-center gap-3">
                    <Building className="size-4 text-muted-foreground shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Address</p>
                      <p className="text-sm font-medium">
                        {[agent?.addressLine1 ?? user.addressLine1,
                          agent?.addressLine2 ?? user.addressLine2,
                          agent?.city ?? user.city,
                          agent?.postalCode ?? user.postalCode,
                          agent?.country ?? user.country].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {(agent || user.commissionRate != null) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Commission</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Percent className="size-4 text-muted-foreground shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Rate</p>
                  <p className="text-sm font-medium">{(agent?.commissionRate ?? user.commissionRate)}%</p>
                </div>
              </div>
              {agent?.commissionType && (
                <>
                  <Separator />
                  <div className="flex items-center gap-3">
                    <Badge className="size-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Type</p>
                      <p className="text-sm font-medium capitalize">{agent.commissionType.toLowerCase()}</p>
                    </div>
                  </div>
                </>
              )}
              {agent && (
                <>
                  <Separator />
                  <div className="flex items-center gap-3">
                    <TrendingUp className="size-4 text-muted-foreground shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Total Sales</p>
                      <p className="text-sm font-medium">LKR {agent.totalSales.toLocaleString()}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex items-center gap-3">
                    <Wallet className="size-4 text-muted-foreground shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Total Commission</p>
                      <p className="text-sm font-medium">LKR {agent.totalCommission.toLocaleString()}</p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {agent && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Account Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Calendar className="size-4 text-muted-foreground shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Member Since</p>
                  <p className="text-sm font-medium">{format(new Date(agent.createdAt), 'MMM d, yyyy')}</p>
                </div>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant={agent.isActive ? 'default' : 'secondary'} className="capitalize">
                  {agent.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Button variant="outline" className="w-full" onClick={() => navigate('/change-password')}>
        <KeyRound className="mr-2 size-4" />
        Change password
      </Button>

      <Button variant="destructive" className="w-full" onClick={handleLogout}>
        Sign out
      </Button>
    </div>
  )
}
