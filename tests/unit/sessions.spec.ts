import { Dexie } from 'dexie'
import { describe, expect, it } from 'vitest'
import { createOwned } from '@/domain/factories'
import { newId } from '@/domain/ids'
import { canCreateSession, filterSessions, sessionNumbers, sessionToResume } from '@/domain/sessions'
import { openDatabase } from '@/services/db'

const zero = createOwned('sessions', 'c1', { isZero: true, status: 'completed' })
const one = createOwned('sessions', 'c1', { order: 1, title: 'Ξεκίνημα', status: 'completed' })
const two = createOwned('sessions', 'c1', { order: 2, title: 'The Heist', status: 'ready' })
const all = [two, zero, one]

describe('session rules', () => {
  it('numbers Session Zero 0 and the rest from 1', () => {
    const numbers = sessionNumbers(all)
    expect([zero, one, two].map(s => numbers.get(s.id))).toEqual([0, 1, 2])
    expect(sessionNumbers([two, one]).get(one.id)).toBe(1)
  })

  it('allows new sessions only when there is no unfinished Session Zero', () => {
    expect(canCreateSession([])).toBe(true)
    expect(canCreateSession(all)).toBe(true)
    expect(canCreateSession([{ ...zero, status: 'ready' }])).toBe(false)
  })

  it('resumes the earliest session that is not completed', () => {
    expect(sessionToResume(all)).toBe(two)
    expect(sessionToResume([zero, one])).toBeUndefined()
  })

  it('filters by title, number and status', () => {
    expect(filterSessions(all, 'ξεκινημα', null)).toEqual([one])
    expect(filterSessions(all, '2', null)).toEqual([two])
    expect(filterSessions(all, 'zero', null)).toEqual([zero])
    expect(filterSessions(all, '', 'ready')).toEqual([two])
  })
})

describe('database version 2', () => {
  it('upgrades version 1 sessions with a status and no Session Zero', async () => {
    const name = `test-${newId()}`
    const old = new Dexie(name)
    old.version(1).stores({ sessions: 'id, ownerId' })
    await old.table('sessions').bulkAdd([
      { id: 's1', ownerId: 'c1', title: 'Played', playedOn: '2026-03-14' },
      { id: 's2', ownerId: 'c1', title: 'Planned', playedOn: null },
    ])
    old.close()

    const db = openDatabase(name)
    expect(await db.sessions.orderBy('id').toArray()).toMatchObject([
      { title: 'Played', status: 'completed', isZero: false },
      { title: 'Planned', status: 'draft', isZero: false },
    ])
    db.close()
  })
})
