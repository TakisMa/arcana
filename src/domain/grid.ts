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
