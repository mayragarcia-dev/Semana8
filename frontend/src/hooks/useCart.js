import { useEffect, useState } from 'react'

const storageKey = 'shopCart'

function readCart() {
  try {
    const lines = JSON.parse(window.localStorage.getItem(storageKey))
    return Array.isArray(lines) ? lines.filter((line) =>
      Number.isSafeInteger(line?.id) && Number.isSafeInteger(line.quantity) &&
      line.quantity > 0 && Number.isSafeInteger(line.unitCents) && typeof line.name === 'string'
    ) : []
  } catch {
    return []
  }
}

export function useCart() {
  const [lines, setLines] = useState(readCart)

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(lines))
  }, [lines])

  function add(product) {
    if (product.stock < 1) return
    setLines((current) => {
      const existing = current.find((line) => line.id === product.id)
      if (existing) {
        return current.map((line) => line.id === product.id && line.quantity < product.stock
          ? { ...line, quantity: line.quantity + 1 }
          : line)
      }
      return [...current, {
        id: product.id,
        name: product.name,
        unitCents: Math.round(Number(product.price) * 100),
        quantity: 1,
      }]
    })
  }

  function changeQuantity(id, quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return
    setLines((current) => current.map((line) => line.id === id ? { ...line, quantity } : line))
  }

  function remove(id) {
    setLines((current) => current.filter((line) => line.id !== id))
  }

  return {
    lines, add, changeQuantity, remove, clear: () => setLines([]),
    count: lines.reduce((count, line) => count + line.quantity, 0),
  }
}
