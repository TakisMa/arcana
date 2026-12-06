import type { GridSettings } from './types'

export interface Point {
  x: number
  y: number
}

/** Snaps a token's top-left corner to the nearest grid intersection. Returns the point unchanged without a grid. */
export function snapToGrid(point: Point, grid: GridSettings): Point {
  if (!grid.enabled || grid.size <= 0) return { x: Math.round(point.x), y: Math.round(point.y) }
  const snap = (value: number, offset: number) => offset + Math.round((value - offset) / grid.size) * grid.size
  return { x: snap(point.x, grid.offsetX), y: snap(point.y, grid.offsetY) }
}

/** Keeps a token of `extent` pixels fully on a map of `width` × `height`. */
export function clampToMap(point: Point, extent: number, width: number, height: number): Point {
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max - extent, 0))
  return { x: clamp(point.x, width), y: clamp(point.y, height) }
}

/** A token's edge length in map pixels. Without a grid, a square is taken as 70 px. */
export function tokenExtent(sizeInSquares: number, grid: GridSettings): number {
  return Math.max(sizeInSquares, 0.5) * (grid.size > 0 ? grid.size : 70)
}

/** A square area on the map: a placed token's top-left corner and edge length. */
export interface Footprint extends Point {
  extent: number
}

const overlaps = (a: Footprint, b: Footprint) =>
  a.x < b.x + b.extent && b.x < a.x + a.extent && a.y < b.y + b.extent && b.y < a.y + a.extent

/**
 * The free spot nearest to `start` for a token of `extent` pixels, searched outward ring by ring one square at a
 * time, so new tokens land beside the ones already there instead of hiding them. Falls back to `start`.
 */
export function freeSpot(
  start: Point,
  extent: number,
  taken: readonly Footprint[],
  grid: GridSettings,
  width: number,
  height: number,
  maxRings = 12,
): Point {
  const step = grid.enabled && grid.size > 0 ? grid.size : extent
  for (let ring = 0; ring <= maxRings; ring++) {
    for (let dy = -ring; dy <= ring; dy++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue
        const x = start.x + dx * step
        const y = start.y + dy * step
        if (x < 0 || y < 0 || x + extent > width || y + extent > height) continue
        if (!taken.some(other => overlaps({ x, y, extent }, other))) return { x, y }
      }
    }
  }
  return start
}
