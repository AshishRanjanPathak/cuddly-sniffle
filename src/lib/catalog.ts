import exercisesData from '@/data/exercises-index.json'
import { computeFacets } from '@/lib/search'
import type { CatalogFacets, Exercise } from '@/types/exercise'

const ALL_EXERCISES = exercisesData as Exercise[]
const EXERCISE_MAP = new Map<string, Exercise>(ALL_EXERCISES.map((e) => [e.id, e]))
const CATALOG_FACETS: CatalogFacets = computeFacets(ALL_EXERCISES)

export function getAllExercises(): Exercise[] {
  return ALL_EXERCISES
}

export function getExerciseById(id: string): Exercise | undefined {
  return EXERCISE_MAP.get(id)
}

export function getCatalogFacets(): CatalogFacets {
  return CATALOG_FACETS
}
