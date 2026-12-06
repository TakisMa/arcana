import type { BattleMap, Id, Token } from './types'

/** D&D 2024 creature sizes and the squares they take up on a 5-foot grid. */
export const CREATURE_SIZES = [
  { title: 'Tiny', squares: 0.5 },
  { title: 'Small or Medium', squares: 1 },
  { title: 'Large', squares: 2 },
  { title: 'Huge', squares: 3 },
  { title: 'Gargantuan', squares: 4 },
] as const

export function sizeTitle(squares: number): string {
  return CREATURE_SIZES.find(size => size.squares === squares)?.title ?? `${squares} squares`
}

/** True when dark text reads better than light text on `hex` (WCAG relative luminance). */
export function isLightColor(hex: string): boolean {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return false
  const value = parseInt(match[1]!, 16)
  const channel = (shift: number) => {
    const c = ((value >> shift) & 0xff) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
  // Above this luminance, black text has more contrast than white text.
  return luminance > 0.179
}

/** The first character of a name, whole even outside the Basic Multilingual Plane, shown on imageless tokens. */
export function tokenInitial(name: string): string {
  return Array.from(name.trim())[0] ?? '?'
}

/** The maps a token is placed on, with how many times. */
export function mapsUsingToken(tokenId: Id, maps: readonly BattleMap[]): { map: BattleMap; count: number }[] {
  return maps
    .map(map => ({ map, count: map.placements.filter(p => p.tokenId === tokenId).length }))
    .filter(entry => entry.count > 0)
}

export type TokenView = Pick<Token, 'name' | 'color' | 'imageAssetId'>
