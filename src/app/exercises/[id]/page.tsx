import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ExerciseStudio } from '@/components/ExerciseStudio'
import { getAllExercises, getCatalogFacets, getExerciseById } from '@/lib/catalog'
import type { Sex } from '@/types/exercise'

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ sex?: string; mistake?: string; form?: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const exercise = getExerciseById(id)
  if (!exercise) return { title: 'Exercise not found' }

  const muscles = exercise.muscles.map((m) => m.name).join(', ')
  return {
    title: exercise.name,
    description: `Interactive 3D form guide for ${exercise.name} (${exercise.category}). Target muscles: ${muscles}. Equipment: ${exercise.equipment.join(', ')}.`,
  }
}

export default async function ExercisePage({ params, searchParams }: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const exercise = getExerciseById(id)
  if (!exercise) notFound()

  const initialSex: Sex = query.sex === 'female' ? 'female' : 'male'
  const initialMistakeId =
    query.mistake && exercise.mistakes.some((m) => m.id === query.mistake)
      ? query.mistake
      : null

  const initialWrongForm = query.form !== 'good'

  return (
    <ExerciseStudio
      exercises={getAllExercises()}
      facets={getCatalogFacets()}
      initialExerciseId={exercise.id}
      initialSex={initialSex}
      initialMistakeId={initialMistakeId}
      initialWrongForm={initialWrongForm}
    />
  )
}
