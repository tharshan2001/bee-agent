import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Trophy, Loader2, Medal, ArrowUpRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { salesService } from '@/services/salesService'
import type { LeaderboardEntry } from '@/types'

function formatPrice(amount: number): string {
  return `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatCompactPrice(amount: number): string {
  const formatted = amount.toLocaleString('en-LK', {
    notation: 'compact',
    compactDisplay: 'short',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  })
  return `LKR ${formatted}`
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

const AVATAR_COLORS = [
  'bg-yellow text-primary-foreground',
  'bg-surface-elevated text-ink',
  'bg-surface-elevated text-ink',
  'bg-surface-elevated text-ink',
  'bg-surface-elevated text-ink',
]

function hashColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

const MEDAL_ICONS = [Medal, Medal, Medal]
const MEDAL_COLORS = ['text-yellow', 'text-muted-foreground', 'text-yellow-deep']

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-elevated">
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}

export default function LeaderboardSummary() {
  const [allEntries, setAllEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    salesService.getMyRank({ metric: 'revenue' })
      .then((data) => {
        if (!cancelled) {
          setAllEntries(data)
          setError(null)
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

  const currentUserEntry = allEntries.find((e) => e.currentUser)
  const topThree = allEntries.filter((e) => e.rank <= 3)
  const maxRevenue = useMemo(() => {
    if (allEntries.length === 0) return 0
    return Math.max(...allEntries.map((e) => e.totalRevenue))
  }, [allEntries])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground">
            <Trophy className="size-4" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-4">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground">
            <Trophy className="size-4" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-destructive">{error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground">
          <Trophy className="size-4 text-yellow" />
          Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {currentUserEntry && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="rounded-lg border-l-2 border-primary bg-primary/10 px-3 py-2.5"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                {currentUserEntry.rank}
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium text-ink">Your Rank</p>
                <p className="text-xs text-body">
                  #{currentUserEntry.rank} of {allEntries.length} &middot; {currentUserEntry.district}
                </p>
              </div>
              <div className="shrink-0 text-right text-sm font-semibold text-ink">
                <span className="hidden sm:inline">{formatPrice(currentUserEntry.totalRevenue)}</span>
                <span className="sm:hidden">{formatCompactPrice(currentUserEntry.totalRevenue)}</span>
              </div>
            </div>
            <ProgressBar value={currentUserEntry.totalRevenue} max={maxRevenue} />
          </motion.div>
        )}

        {topThree.length > 0 && (
          <ScrollArea className="max-h-36">
            <div className="space-y-1">
              {topThree.map((entry) => {
                const MedalIcon = MEDAL_ICONS[entry.rank - 1]
                const color = MEDAL_COLORS[entry.rank - 1]
                return (
                  <div
                    key={entry.agentId}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-surface"
                  >
                    <MedalIcon className={cn('size-4 shrink-0', color)} />
                    <div
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-md text-[10px] font-bold',
                        hashColor(entry.agentName),
                      )}
                    >
                      {getInitials(entry.agentName)}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-ink">{entry.agentName}</span>
                      <span className="truncate text-xs text-body">{entry.district}</span>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-body">
                      {formatCompactPrice(entry.totalRevenue)}
                    </span>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        )}

        <Link to="/leaderboard">
          <Button variant="outline" size="sm" className="w-full">
            View full leaderboard
            <ArrowUpRight className="size-3" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
