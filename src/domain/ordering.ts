import type { Id } from './types'

interface Ordered {
  id: Id
  order: number
  createdAt: string
}

/** Compares by `order`, ties broken by creation time so the result is stable. */
export function compareByOrder(a: Ordered, b: Ordered): number {
  return a.order - b.order || a.createdAt.localeCompare(b.createdAt)
}

export function sortByOrder<T extends Ordered>(items: readonly T[]): T[] {
  return [...items].sort(compareByOrder)
}

/** The order value for a new item at the end of the list. */
export function nextOrder(items: readonly Ordered[]): number {
  return items.reduce((max, item) => Math.max(max, item.order), 0) + 1
}

/** Displayed numbers (1, 2, 3, …) derived from the current order. */
export function displayNumbers(items: readonly Ordered[]): Map<Id, number> {
  return new Map(sortByOrder(items).map((item, index) => [item.id, index + 1]))
}

/**
 * Moves an item one place up or down. Returns the new `order` for every item whose value changes; empty when the
 * item is already at that end. Orders are renumbered 1…n, which also repairs duplicates.
 */
export function moveItem(items: readonly Ordered[], id: Id, direction: -1 | 1): Map<Id, number> {
  const sorted = sortByOrder(items)
  const index = sorted.findIndex(item => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= sorted.length) return new Map()
  ;[sorted[index], sorted[target]] = [sorted[target]!, sorted[index]!]
  const changes = new Map<Id, number>()
  sorted.forEach((item, i) => {
    if (item.order !== i + 1) changes.set(item.id, i + 1)
  })
  return changes
}
