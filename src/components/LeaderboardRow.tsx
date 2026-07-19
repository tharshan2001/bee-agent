import { cn } from '@/lib/utils'
import type { LeaderboardEntry } from '@/types'
import { Trophy } from 'lucide-react'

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

function formatMetricShort(entry: LeaderboardEntry, metric: Props['metric']): string {
  switch (metric) {
    case 'revenue':
      return formatCompactPrice(entry.totalRevenue)
    case 'orders':
      return `${entry.totalOrders}`
    case 'commission':
      return formatCompactPrice(entry.totalCommission)
    case 'avgOrderValue':
      return formatCompactPrice(entry.avgOrderValue)
  }
}

function formatMetricFull(entry: LeaderboardEntry, metric: Props['metric']): string {
  switch (metric) {
    case 'revenue':
      return formatPrice(entry.totalRevenue)
    case 'orders':
      return `${entry.totalOrders} orders`
    case 'commission':
      return formatPrice(entry.totalCommission)
    case 'avgOrderValue':
      return formatPrice(entry.avgOrderValue)
  }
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

interface Props {
  entry: LeaderboardEntry
  metric: 'revenue' | 'orders' | 'commission' | 'avgOrderValue'
  maxValue?: number
}

const MEDAL_COLORS = ['text-yellow', 'text-muted-foreground', 'text-yellow-deep']

function RankBadge({ rank }: { rank: number }) {
  if (rank <= 3) {
    return <Trophy className={cn('size-5 shrink-0', MEDAL_COLORS[rank - 1])} />
  }
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-surface-elevated text-xs font-semibold text-muted-foreground">
      {rank}
    </span>
  )
}

function ProgressBar({ value, max, currentUser }: { value: number; max: number; currentUser: boolean }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div className="h-1 w-full overflow-hidden rounded-full bg-surface-elevated">
      <div
        className={cn('h-full rounded-full transition-all', currentUser ? 'bg-primary' : 'bg-primary/30')}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export default function LeaderboardRow({ entry, metric, maxValue }: Props) {
  const currentMax = maxValue ?? (() => {
    switch (metric) {
      case 'revenue': return entry.totalRevenue
      case 'orders': return entry.totalOrders
      case 'commission': return entry.totalCommission
      case 'avgOrderValue': return entry.avgOrderValue
    }
  })()

  const currentValue = (() => {
    switch (metric) {
      case 'revenue': return entry.totalRevenue
      case 'orders': return entry.totalOrders
      case 'commission': return entry.totalCommission
      case 'avgOrderValue': return entry.avgOrderValue
    }
  })()

  return (
    <div
      className={cn(
        'rounded-lg px-3 py-2.5 transition-colors',
        entry.currentUser && 'border-l-2 border-primary bg-primary/10',
        !entry.currentUser && 'hover:bg-surface',
      )}
    >
      {/* Mobile layout */}
      <div className="flex items-center gap-2 md:hidden">
        <RankBadge rank={entry.rank} />
        <div
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-md text-xs font-bold',
            hashColor(entry.agentName),
          )}
        >
          {getInitials(entry.agentName)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-ink">{entry.agentName}</span>
            {entry.currentUser && (
              <span className="shrink-0 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                You
              </span>
            )}
          </div>
          <span className="truncate text-xs text-body">
            {entry.district} &middot; {entry.agentCode}
          </span>
        </div>
        <div className="shrink-0 text-right text-sm font-semibold tabular-nums text-ink">
          {formatMetricShort(entry, metric)}
        </div>
      </div>

      {/* Desktop layout */}
      <div className="hidden items-center gap-3 md:flex">
        <RankBadge rank={entry.rank} />
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-md text-xs font-bold',
            hashColor(entry.agentName),
          )}
        >
          {getInitials(entry.agentName)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-ink">{entry.agentName}</span>
            {entry.currentUser && (
              <span className="shrink-0 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                You
              </span>
            )}
          </div>
          <span className="truncate text-xs text-body">
            {entry.district} &middot; {entry.agentCode}
          </span>
        </div>
        <div className="shrink-0 text-right text-sm tabular-nums">
          <span className="font-semibold text-ink">{formatMetricFull(entry, metric)}</span>
        </div>
      </div>

      <div className="mt-1.5 md:mt-1 md:pl-11">
        <ProgressBar value={currentValue} max={currentMax} currentUser={entry.currentUser} />
      </div>
    </div>
  )
}
