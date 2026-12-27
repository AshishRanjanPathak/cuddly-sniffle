import { NextRequest, NextResponse } from 'next/server'
import { getAllExercises, getCatalogFacets } from '@/lib/catalog'
import { filterAndRankExercises } from '@/lib/search'
import type { MuscleScope, SortOption } from '@/types/exercise'

const VALID_SORTS = new Set<SortOption>([
  'relevance',
  'name-asc',
  'name-desc',
  'mistakes-desc',
  'duration-asc',
  'duration-desc',
  'muscle-asc',
])

function splitParam(value: string | null): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const query = params.get('q') ?? ''
  const muscles = splitParam(params.get('muscle'))
  const categories = splitParam(params.get('category'))
  const equipment = splitParam(params.get('equipment'))
  const region = params.get('region') ?? ''
  const scopeParam = params.get('scope')
  const muscleScope: MuscleScope = scopeParam === 'primary' ? 'primary' : 'any'
  const sortParam = params.get('sort') as SortOption | null
  const sort: SortOption = sortParam && VALID_SORTS.has(sortParam) ? sortParam : 'relevance'

  const offset = Math.max(0, Number.parseInt(params.get('offset') ?? '0', 10) || 0)
  const rawLimit = Number.parseInt(params.get('limit') ?? '680', 10)
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 680) : 680

  const all = getAllExercises()
  const ranked = filterAndRankExercises(all, {
    query,
    muscles,
    muscleScope,
    categories,
    equipment,
    region,
    favoritesOnly: false,
    sort,
  })

  const items = ranked.slice(offset, offset + limit).map((r) => ({
    ...r.exercise,
    score: r.score,
    matchedFields: r.matchedFields,
  }))

  return NextResponse.json({
    total: ranked.length,
    offset,
    limit,
    items,
    facets: params.get('facets') === '1' ? getCatalogFacets() : undefined,
  })
}
