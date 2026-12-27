export type Sex = 'male' | 'female'

export interface MuscleShare {
  name: string
  share: number
}

export interface ExerciseMistake {
  id: string
  label: string
  region: string
}

export interface Exercise {
  id: string
  name: string
  muscles: MuscleShare[]
  primaryMuscle: string
  mistakes: ExerciseMistake[]
  frames: number
  fps: number
  durationSec: number
  set: string
  category: string
  equipment: string[]
  regions: string[]
  hasWater: boolean
  hasEquipment: boolean
  stepCount: number
}

export type SortOption =
  | 'relevance'
  | 'name-asc'
  | 'name-desc'
  | 'mistakes-desc'
  | 'duration-asc'
  | 'duration-desc'
  | 'muscle-asc'

export type MuscleScope = 'any' | 'primary'

export interface SearchFilters {
  query: string
  muscles: string[]
  muscleScope: MuscleScope
  categories: string[]
  equipment: string[]
  region: string
  favoritesOnly: boolean
  sort: SortOption
}

export interface FacetItem {
  value: string
  count: number
}

export interface CatalogFacets {
  muscles: FacetItem[]
  primaryMuscles: FacetItem[]
  categories: FacetItem[]
  equipment: FacetItem[]
  regions: FacetItem[]
}

export interface SearchResult {
  exercise: Exercise
  score: number
  matchedFields: string[]
}

export const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  muscles: [],
  muscleScope: 'any',
  categories: [],
  equipment: [],
  region: '',
  favoritesOnly: false,
  sort: 'relevance',
}
