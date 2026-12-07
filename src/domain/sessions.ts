/** Session rules: Session Zero, statuses, numbering and what to prepare next. */
import { compareByOrder } from './ordering'
import { matchesQuery } from './search'
import type { Id, Session, SessionStatus } from './types'

export const SESSION_ZERO_TITLE = 'Session Zero'

/** Session Zero comes first; the rest follow their order. */
export function compareSessions(a: Session, b: Session): number {
  return Number(b.isZero) - Number(a.isZero) || compareByOrder(a, b)
}

/** Displayed numbers derived from the current order: Session Zero is 0, the others are 1, 2, 3, … */
export function sessionNumbers(sessions: readonly Session[]): Map<Id, number> {
  let next = 1
  return new Map([...sessions].sort(compareSessions).map(s => [s.id, s.isZero ? 0 : next++]))
}

export function sessionTitle(session: Session): string {
  return session.title || (session.isZero ? SESSION_ZERO_TITLE : 'Untitled session')
}

/**
 * Further sessions wait until Session Zero is completed. Campaigns without one (made before Session Zero existed,
 * or whose DM deleted it) are not held back.
 */
export function canCreateSession(sessions: readonly Session[]): boolean {
  return sessions.every(s => !s.isZero || s.status === 'completed')
}

/** The earliest session that has not been completed. */
export function sessionToResume(sessions: readonly Session[]): Session | undefined {
  return [...sessions].sort(compareSessions).find(s => s.status !== 'completed')
}

/** Sessions whose title or number matches the query and, when given, with that status. */
export function filterSessions(sessions: readonly Session[], query: string, status: SessionStatus | null): Session[] {
  const numbers = sessionNumbers(sessions)
  const number = query.trim()
  return sessions.filter(
    s =>
      (!status || s.status === status) &&
      (matchesQuery(sessionTitle(s), query) || String(numbers.get(s.id)) === number),
  )
}

/** Values for sessions stored before Session Zero and statuses existed: a session with a play date was played. */
export function legacySessionFields(session: { playedOn?: unknown }): Pick<Session, 'isZero' | 'status'> {
  return { isZero: false, status: session.playedOn ? 'completed' : 'draft' }
}
