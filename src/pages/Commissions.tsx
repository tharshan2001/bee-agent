import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const history = [
  { date: '2026-06-05', order: '#ORD-001', amount: 'LKR 120', status: 'paid' },
  { date: '2026-06-04', order: '#ORD-002', amount: 'LKR 340', status: 'paid' },
  { date: '2026-06-03', order: '#ORD-003', amount: 'LKR 80', status: 'pending' },
]

export default function Commissions() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">My Commissions</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground">Total Earned</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold text-brand-green">LKR 540</p>
        </CardContent>
      </Card>
      <div className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">History</h2>
        {history.map((item) => (
          <Card key={item.order}>
            <CardContent className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium">{item.order}</p>
                <p className="text-xs text-muted-foreground">{item.date}</p>
              </div>
              <p className="text-sm font-semibold">{item.amount}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
