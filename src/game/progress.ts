import { PLACE_IDS, type PlaceId } from './world'

/** File formats the Data Lake project reads, in the order they are fished. */
export const FORMATS = ['csv', 'json', 'xlsx', 'parquet'] as const
export type Format = (typeof FORMATS)[number]

export const catchAt = (n: number): Format => FORMATS[n % FORMATS.length]

/** Reads saved progress. Anything unexpected counts as no progress. */
export function parseVisited(raw: string | null): PlaceId[] {
  if (!raw) return []
  try {
    const saved: unknown = JSON.parse(raw)
    return Array.isArray(saved) ? PLACE_IDS.filter((id) => saved.includes(id)) : []
  } catch {
    return []
  }
}
