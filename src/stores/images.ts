import { newId, now } from '@/domain/ids'
import { withPatch } from '@/domain/records'
import type { Asset, BattleMap, Id, Token } from '@/domain/types'
import { storage } from '@/services/storage'

export const MAX_IMAGE_BYTES = 50 * 1024 * 1024
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml']

/** Why a file can't be used as an image, or null when it can. */
export function imageProblem(file: Blob): string | null {
  if (!file.type.startsWith('image/')) return 'Choose an image file (PNG, JPEG, WebP, GIF, AVIF or SVG).'
  if (file.size > MAX_IMAGE_BYTES) return 'This image is larger than 50 MB. Choose a smaller file.'
  return null
}

export function createAsset(ownerId: Id, file: Blob, name = (file as File).name || 'image'): Asset {
  const at = now()
  return { id: newId(), ownerId, createdAt: at, updatedAt: at, name, mime: file.type, blob: file }
}

type ImageRecord = Token | BattleMap

/**
 * The record with a new image (or none), written in one transaction with the new asset; the replaced image is
 * deleted. Returns the saved record for the store to commit to memory.
 */
export async function swapImage<T extends ImageRecord>(
  kind: 'tokens' | 'maps',
  record: T,
  file: Blob | null,
  extra: Partial<T> = {},
): Promise<T> {
  if (file) {
    const problem = imageProblem(file)
    if (problem) throw new Error(problem)
  }
  const db = storage()
  const asset = file ? createAsset(record.ownerId, file) : null
  const next = withPatch<T>(record, { ...extra, imageAssetId: asset?.id ?? null } as Partial<T>)
  await db.transaction(async () => {
    if (asset) await db.assets.put(asset)
    await (db[kind] as unknown as { put(r: T): Promise<void> }).put(next)
    if (record.imageAssetId) await db.assets.remove([record.imageAssetId])
  })
  return next
}
