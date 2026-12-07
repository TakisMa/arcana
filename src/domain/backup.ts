import { createCampaign, createOwned } from './factories'
import { newId } from './ids'
import { legacySessionFields } from './sessions'
import { OWNED_KINDS, type Asset, type Campaign, type Id, type OwnedKind, type OwnedRecordByKind } from './types'

/** Version of the backup file layout. Raise it when the layout changes, and keep reading every older version. */
export const BACKUP_FORMAT_VERSION = 2
export const BACKUP_FORMAT = 'arcana-backup'

/** An image in a backup: the asset row with its bytes as base64 instead of a Blob. */
export type BackupAsset = Omit<Asset, 'blob'> & { data: string }

export type BackupRecords = { [K in OwnedKind]: OwnedRecordByKind[K][] }

/** One campaign with everything it owns. */
export interface CampaignBundle {
  campaign: Campaign
  records: BackupRecords
  assets: BackupAsset[]
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  /** ISO 8601. */
  exportedAt: string
  campaigns: CampaignBundle[]
}

export class BackupError extends Error {}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isId = (value: unknown): value is Id => typeof value === 'string' && value.length > 0

function emptyRecords(): BackupRecords {
  return Object.fromEntries(OWNED_KINDS.map(kind => [kind, []])) as unknown as BackupRecords
}

/**
 * Reads a parsed backup file. Missing fields get their defaults, so files from older versions and hand-edited
 * files still load; anything that can't be a backup is refused with a message for the DM.
 */
export function readBackup(json: unknown): BackupFile {
  if (!isObject(json) || json.format !== BACKUP_FORMAT) throw new BackupError('This file is not an Arcana backup.')
  const version = json.formatVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new BackupError('This backup has no valid format version.')
  }
  if (version > BACKUP_FORMAT_VERSION) {
    throw new BackupError('This backup was made by a newer version of Arcana. Update Arcana to import it.')
  }
  if (!Array.isArray(json.campaigns)) throw new BackupError('This backup has no campaigns.')

  const campaigns = json.campaigns.map((raw, index): CampaignBundle => {
    if (!isObject(raw) || !isObject(raw.campaign) || !isId(raw.campaign.id)) {
      throw new BackupError(`Campaign ${index + 1} in this backup is damaged.`)
    }
    const { id, createdAt, updatedAt } = raw.campaign
    const campaign: Campaign = {
      ...createCampaign(),
      ...raw.campaign,
      id,
      ...(typeof createdAt === 'string' ? { createdAt } : {}),
      ...(typeof updatedAt === 'string' ? { updatedAt } : {}),
    } as Campaign

    const records = emptyRecords()
    const rawRecords = isObject(raw.records) ? raw.records : {}
    for (const kind of OWNED_KINDS) {
      const rows = rawRecords[kind]
      if (rows === undefined) continue
      if (!Array.isArray(rows)) throw new BackupError(`The ${kind} of “${campaign.name}” are damaged.`)
      ;(records[kind] as unknown[]) = rows.map(row => {
        if (!isObject(row) || !isId(row.id)) throw new BackupError(`The ${kind} of “${campaign.name}” are damaged.`)
        const base = createOwned(kind, campaign.id)
        // Version 1 sessions have no status or Session Zero flag.
        const legacy = kind === 'sessions' && version < 2 ? legacySessionFields(row) : {}
        return { ...base, ...legacy, ...row, ownerId: campaign.id }
      })
    }

    const assets = (Array.isArray(raw.assets) ? raw.assets : []).map((row): BackupAsset => {
      if (!isObject(row) || !isId(row.id) || typeof row.data !== 'string' || typeof row.mime !== 'string') {
        throw new BackupError(`An image of “${campaign.name}” is damaged.`)
      }
      return {
        id: row.id,
        ownerId: campaign.id,
        createdAt: typeof row.createdAt === 'string' ? row.createdAt : campaign.createdAt,
        updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : campaign.updatedAt,
        name: typeof row.name === 'string' ? row.name : 'image',
        mime: row.mime,
        data: row.data,
      }
    })

    return { campaign, records, assets }
  })

  return {
    format: BACKUP_FORMAT,
    formatVersion: version,
    exportedAt: typeof json.exportedAt === 'string' ? json.exportedAt : '',
    campaigns,
  }
}

/**
 * The same campaign with a new ID for every record, image and placement, and every reference updated to match.
 * Used to import a campaign that already exists on this device as a separate copy.
 */
export function withNewIds(bundle: CampaignBundle): CampaignBundle {
  const ids = new Map<Id, Id>()
  const fresh = (id: Id) => {
    let next = ids.get(id)
    if (!next) ids.set(id, (next = newId()))
    return next
  }
  // References to records missing from the bundle are dropped rather than left dangling.
  const ref = (id: Id | null | undefined) => (id && ids.has(id) ? ids.get(id)! : null)

  const campaignId = fresh(bundle.campaign.id)
  for (const kind of OWNED_KINDS) for (const row of bundle.records[kind]) fresh(row.id)
  for (const asset of bundle.assets) fresh(asset.id)

  const { records } = bundle
  const owned = <T extends { id: Id }>(row: T) => ({ ...row, id: ids.get(row.id)!, ownerId: campaignId })
  const entityRef = <T extends { id: Id }>(value: T) => ({ ...value, id: ids.get(value.id) ?? value.id })

  return {
    campaign: { ...bundle.campaign, id: campaignId, coverAssetId: ref(bundle.campaign.coverAssetId) },
    assets: bundle.assets.map(owned),
    records: {
      sessions: records.sessions.map(owned),
      players: records.players.map(owned),
      npcs: records.npcs.map(owned),
      organizations: records.organizations.map(owned),
      locations: records.locations.map(row => ({ ...owned(row), parentId: ref(row.parentId) })),
      links: records.links.map(row => ({ ...owned(row), from: entityRef(row.from), to: entityRef(row.to) })),
      tokens: records.tokens.map(row => ({
        ...owned(row),
        imageAssetId: ref(row.imageAssetId),
        linkedRef: row.linkedRef && ids.has(row.linkedRef.id) ? entityRef(row.linkedRef) : null,
      })),
      maps: records.maps.map(row => ({
        ...owned(row),
        imageAssetId: ref(row.imageAssetId),
        locationId: ref(row.locationId),
        placements: row.placements
          .filter(placement => ids.has(placement.tokenId))
          .map(placement => ({ ...placement, id: newId(), tokenId: ids.get(placement.tokenId)! })),
      })),
    },
  }
}

/** A file name for a backup: the date and, for one campaign, its name (only characters file systems refuse removed). */
export function backupFileName(campaigns: readonly Campaign[], date: Date): string {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-')
  const label =
    campaigns.length === 1
      ? // Control characters are refused by file systems too.
        // eslint-disable-next-line no-control-regex
        campaigns[0]!.name.replace(/\s*[\\/:*?"<>|\u0000-\u001f]+\s*/g, ' ').trim() || 'campaign'
      : 'campaigns'
  return `arcana-${label}-${day}.json`
}
