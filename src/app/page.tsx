import { ExerciseStudio } from '@/components/ExerciseStudio'
import { getAllExercises, getCatalogFacets } from '@/lib/catalog'

export default function HomePage() {
  const exercises = getAllExercises()
  const facets = getCatalogFacets()

  return (
    <ExerciseStudio
      exercises={exercises}
      facets={facets}
      initialExerciseId="barbell-bench-press"
    />
  )
}
