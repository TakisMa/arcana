/** Case- and accent-insensitive "contains" match for list filters. Works for any script. */
export function matchesQuery(text: string, query: string): boolean {
  const fold = (value: string) =>
    value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLocaleLowerCase()
  const q = fold(query.trim())
  return !q || fold(text).includes(q)
}
