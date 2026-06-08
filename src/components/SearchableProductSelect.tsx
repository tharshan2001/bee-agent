import { useState, useRef, useEffect, useMemo } from 'react'
import { Input } from '@/components/ui/input'
import type { ProductResponse } from '@/types'

function formatPrice(amount: number): string {
  return `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

interface Props {
  products: ProductResponse[]
  value: string
  onSelect: (code: string) => void
}

export default function SearchableProductSelect({ products, value, onSelect }: Props) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [highlightIndex, setHighlightIndex] = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selectedProduct = products.find((p) => p.itemCode === value)

  const filtered = useMemo(
    () =>
      query
        ? products.filter(
            (p) =>
              p.name.toLowerCase().includes(query.toLowerCase()) ||
              p.itemCode.toLowerCase().includes(query.toLowerCase()),
          )
        : [],
    [products, query],
  )

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setQuery(val)
    setHighlightIndex(0)
    setIsOpen(true)
    if (val === '') {
      onSelect('')
    }
  }

  const handleSelect = (code: string) => {
    onSelect(code)
    setQuery('')
    setIsOpen(false)
    inputRef.current?.blur()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || filtered.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIndex((prev) => (prev + 1) % filtered.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIndex((prev) => (prev - 1 + filtered.length) % filtered.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      handleSelect(filtered[highlightIndex].itemCode)
    } else if (e.key === 'Escape') {
      setIsOpen(false)
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <Input
        ref={inputRef}
        placeholder="Search product..."
        value={selectedProduct && !query ? `${selectedProduct.name} (${selectedProduct.itemCode})` : query}
        onChange={handleInputChange}
        onFocus={() => {
          setQuery('')
          if (selectedProduct) onSelect('')
        }}
        onKeyDown={handleKeyDown}
        autoComplete="off"
      />
      {isOpen && filtered.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-auto rounded-lg border bg-popover p-1 shadow-md">
          {filtered.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === highlightIndex}
              className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm ${
                i === highlightIndex ? 'bg-accent text-accent-foreground' : 'text-popover-foreground'
              }`}
              onMouseDown={() => handleSelect(p.itemCode)}
              onMouseEnter={() => setHighlightIndex(i)}
            >
              <span className="truncate">
                {p.name} <span className="text-muted-foreground">({p.itemCode})</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatPrice(p.price)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
