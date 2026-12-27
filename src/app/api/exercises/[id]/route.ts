import { NextResponse } from 'next/server'
import { getAllExercises, getExerciseById } from '@/lib/catalog'
import { getRelatedExercises } from '@/lib/search'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const exercise = getExerciseById(id)
  if (!exercise) {
    return NextResponse.json({ error: 'Exercise not found' }, { status: 404 })
  }

  const related = getRelatedExercises(exercise, getAllExercises(), 8)
  return NextResponse.json({
    exercise,
    related,
  })
}
