import { useEffect, useState, useMemo } from 'react'
import { Loader2, AlertCircle, Medal } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent } from '@/components/ui/card'
import LeaderboardRow from '@/components/LeaderboardRow'
import { salesService } from '@/services/salesService'
import type { LeaderboardEntry } from '@/types'

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    salesService
      .getLeaderboard({ metric: 'orders', limit: 50 })
      .then((data) => {
        if (!cancelled) {
          setEntries(data)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load leaderboard')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [])

  const maxValue = useMemo(() => {
    if (entries.length === 0) return 0
    return Math.max(...entries.map((e) => e.totalOrders))
  }, [entries])

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <AlertCircle className="size-8 text-destructive" />
        <p className="text-sm text-destructive">{error}</p>
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <Medal className="size-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No leaderboard data yet</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6">
          <ScrollArea className="max-h-[60vh] md:max-h-[65vh]">
            <div className="space-y-0.5 pr-1">
              {entries.map((entry) => (
                <LeaderboardRow
                  key={entry.agentId}
                  entry={entry}
                  metric="orders"
                  maxValue={maxValue}
                />
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}
