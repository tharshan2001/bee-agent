import { useAuthStore } from '@/stores/authStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ShoppingCart, Wallet, TrendingUp } from 'lucide-react'

const stats = [
  { label: 'Orders Today', value: '12', icon: ShoppingCart, color: 'text-brand-green' },
  { label: 'Commission Earned', value: 'LKR 2,450', icon: Wallet, color: 'text-blue-500' },
  { label: 'This Week', value: 'LKR 8,200', icon: TrendingUp, color: 'text-purple-500' },
]

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Dashboard</h1>
        {user?.firstName && (
          <p className="text-sm text-muted-foreground">Welcome back, {user.firstName}!</p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <Icon className={`size-5 ${color}`} />
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
