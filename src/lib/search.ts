import type { CatalogFacets, Exercise, SearchFilters, SearchResult } from '@/types/exercise'

/** Common gym abbreviations and anatomical synonyms for smarter search. */
const ALIASES: Record<string, string[]> = {
  abs: ['core', 'obliques', 'crunch', 'plank', 'sit-up', 'situp'],
  ab: ['core', 'obliques', 'crunch', 'plank'],
  stomach: ['core', 'obliques'],
  pecs: ['chest'],
  pec: ['chest'],
  bis: ['biceps'],
  bi: ['biceps'],
  guns: ['biceps', 'triceps'],
  arms: ['biceps', 'triceps', 'forearms'],
  arm: ['biceps', 'triceps', 'forearms'],
  tris: ['triceps'],
  tri: ['triceps'],
  quad: ['quads'],
  quads: ['quads'],
  thigh: ['quads', 'hamstrings', 'adductors'],
  ham: ['hamstrings'],
  hams: ['hamstrings'],
  hammie: ['hamstrings'],
  butt: ['glutes'],
  booty: ['glutes'],
  glute: ['glutes'],
  bum: ['glutes'],
  hip: ['glutes', 'hip flexors', 'abductors', 'adductors'],
  hips: ['glutes', 'hip flexors', 'abductors', 'adductors'],
  groin: ['adductors'],
  inner: ['adductors'],
  outer: ['abductors'],
  calf: ['calves'],
  shin: ['tibialis'],
  shins: ['tibialis'],
  delt: ['front delts', 'side delts', 'rear delts'],
  delts: ['front delts', 'side delts', 'rear delts'],
  shoulder: ['front delts', 'side delts', 'rear delts'],
  shoulders: ['front delts', 'side delts', 'rear delts'],
  lat: ['lats'],
  lats: ['lats'],
  back: ['lats', 'upper back', 'lower back', 'traps'],
  trap: ['traps'],
  erector: ['lower back'],
  lumbar: ['lower back'],
  wrist: ['forearms'],
  grip: ['forearms'],
  db: ['dumbbell'],
  bb: ['barbell'],
  kb: ['kettlebell'],
  bw: ['bodyweight'],
  ez: ['ez bar'],
  rdl: ['romanian deadlift'],
  sldl: ['stiff leg deadlift', 'straight leg deadlift'],
  dl: ['deadlift'],
  ohp: ['overhead press', 'shoulder press'],
  bp: ['bench press'],
  sq: ['squat'],
  trx: ['rings / straps', 'suspension'],
  band: ['resistance band'],
  bands: ['resistance band'],
  banded: ['resistance band'],
  swim: ['pool / water', 'swimming'],
  water: ['pool / water'],
  pool: ['pool / water'],
  aqua: ['pool / water'],
  cardio: ['cardio & conditioning'],
  hiit: ['cardio & conditioning', 'power & olympic'],
  plyo: ['power & olympic', 'plyo box', 'jump'],
  stretch: ['mobility & stretch'],
  mobility: ['mobility & stretch'],
  warmup: ['mobility & stretch'],
  pushup: ['push-up', 'push up'],
  pushups: ['push-up', 'push up'],
  pullup: ['pull-up', 'pull up'],
  pullups: ['pull-up', 'pull up'],
  chinup: ['chin-up', 'chin up'],
  chinups: ['chin-up', 'chin up'],
  situp: ['sit-up', 'sit up'],
  situps: ['sit-up', 'sit up'],
  stepup: ['step-up', 'step up'],
  stepups: ['step-up', 'step up'],
  pulldown: ['pull-down', 'lat pulldown'],
  pushdown: ['push-down', 'triceps'],
  run: ['treadmill', 'sprint', 'jog'],
  jog: ['treadmill', 'run'],
  bike: ['air bike', 'cycling', 'cardio machine'],
  cycle: ['air bike', 'cycling', 'cardio machine'],
  leg: ['quads', 'hamstrings', 'glutes', 'calves'],
  legs: ['quads', 'hamstrings', 'glutes', 'calves'],
}

/** Normalize punctuation, hyphens, and whitespace for resilient matching. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[-_/.,()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function compactText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

function tokenizeQuery(query: string): string[] {
  const normalized = normalizeText(query)
  if (!normalized) return []
  return normalized.split(' ').filter(Boolean)
}

/**
 * Matches a term against normalized text with word-boundary awareness for short terms
 * (prevents false positives like "bb" matching "dumbbell", "kb" matching "kickback",
 * or "rdl" matching "forwa[rd l]unge").
 */
function termMatches(term: string, haystack: string, words: string[]): boolean {
  if (!term) return false

  // Multi-word phrase match (e.g. "romanian deadlift", "overhead press")
  if (term.includes(' ')) {
    const paddedHaystack = ` ${haystack} `
    if (paddedHaystack.includes(` ${term} `)) return true
    if (haystack.includes(term)) return true
    return false
  }

  // Short terms (<= 3 chars): match strictly against word starts/exact words (never mid-word)
  if (term.length <= 3) {
    if (term.length <= 2) {
      return words.some((w) => w === term)
    }
    return words.some((w) => w === term || (term.endsWith('s') && w === term.slice(0, -1)))
  }

  // Longer single words: exact/substring or simple plural trimming
  if (haystack.includes(term)) return true
  if (term.endsWith('s') && haystack.includes(term.slice(0, -1))) return true

  // Compound word matching only for >= 5 chars (e.g. "pushup" -> "pushup" inside compact name)
  if (term.length >= 5) {
    const compactTerm = compactText(term)
    if (compactText(haystack).includes(compactTerm)) return true
  }

  return false
}

function scoreTerm(
  token: string,
  nameNorm: string,
  nameWords: string[],
  idNorm: string,
  idWords: string[],
  primaryNorm: string,
  primaryWords: string[],
  musclesMeta: { norm: string; words: string[]; share: number }[],
  categoryNorm: string,
  categoryWords: string[],
  equipmentMeta: { norm: string; words: string[] }[],
  mistakesMeta: { norm: string; words: string[] }[],
  regionsMeta: { norm: string; words: string[] }[]
): { score: number; field: string | null } {
  const aliases = ALIASES[token] ?? []
  // Check raw token first; aliases expand abbreviations cleanly
  const candidates = [{ term: token, isAlias: false }, ...aliases.map((term) => ({ term, isAlias: true }))]

  let bestScore = 0
  let bestField: string | null = null

  const update = (score: number, field: string) => {
    if (score > bestScore) {
      bestScore = score
      bestField = field
    }
  }

  for (const { term, isAlias } of candidates) {
    const mult = isAlias ? 0.92 : 1
    const isShortRaw = !isAlias && token.length <= 3

    // For short abbreviations that have aliases (e.g. "bb", "db", "kb", "rdl"), only allow
    // raw match against exact whole words, never mid-word substrings.
    if (term.includes(' ')) {
      if (` ${nameNorm} `.includes(` ${term} `)) {
        update(160 * mult, 'name')
      } else if (nameNorm.includes(term)) {
        update(120 * mult, 'name')
      }
      if (idNorm.includes(term)) {
        update(80 * mult, 'name')
      }
    } else if (!isShortRaw) {
      if (nameWords.some((w) => w === term || (term.length >= 4 && term.endsWith('s') && w === term.slice(0, -1)))) {
        update(150 * mult, 'name')
      } else if (nameWords.some((w) => w.startsWith(term))) {
        update(122 * mult, 'name')
      } else if (termMatches(term, nameNorm, nameWords)) {
        update(95 * mult, 'name')
      }
      if (termMatches(term, idNorm, idWords)) {
        update(72 * mult, 'name')
      }
    } else {
      if (nameWords.some((w) => w === term)) {
        update(140 * mult, 'name')
      } else if (term.length >= 3 && nameWords.some((w) => w.startsWith(term) && !aliases.length)) {
        update(100 * mult, 'name')
      }
    }

    // Muscle matches (primary muscle ranked meaningfully higher than secondary)
    if (termMatches(term, primaryNorm, primaryWords)) {
      update(110 * mult, 'primary muscle')
    } else {
      for (const m of musclesMeta) {
        if (termMatches(term, m.norm, m.words)) {
          update((55 + 25 * m.share) * mult, 'muscle')
        }
      }
    }

    if (termMatches(term, categoryNorm, categoryWords)) {
      update(72 * mult, 'category')
    }

    if (equipmentMeta.some((eq) => termMatches(term, eq.norm, eq.words))) {
      update(84 * mult, 'equipment')
    }

    // Skip noisy mistake/region matches for short abbreviated alias queries like "abs", "rdl", "bb"
    if (!isShortRaw || aliases.length === 0) {
      if (mistakesMeta.some((m) => termMatches(term, m.norm, m.words))) {
        update(36 * mult, 'mistake')
      }
      if (regionsMeta.some((r) => termMatches(term, r.norm, r.words))) {
        update(30 * mult, 'form region')
      }
    }
  }

  return { score: bestScore, field: bestField }
}

/** Light fuzzy subsequence check for slight typos on single queries >= 5 chars. */
function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 5) return false
  let ni = 0
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) ni++
  }
  return ni === needle.length
}

/** Filter and rank exercises across name, muscles, category, equipment, mistakes, and aliases. */
export function filterAndRankExercises(
  exercises: Exercise[],
  filters: SearchFilters,
  favorites: ReadonlySet<string> = new Set()
): SearchResult[] {
  const tokens = tokenizeQuery(filters.query)
  const queryNorm = normalizeText(filters.query)
  const queryCompact = compactText(filters.query)
  const hasQuery = tokens.length > 0

  const muscleFilterSet = new Set(filters.muscles)
  const categoryFilterSet = new Set(filters.categories)
  const equipmentFilterSet = new Set(filters.equipment)

  const results: SearchResult[] = []

  for (const exercise of exercises) {
    // Facet filters
    if (filters.favoritesOnly && !favorites.has(exercise.id)) continue

    if (muscleFilterSet.size > 0) {
      if (filters.muscleScope === 'primary') {
        if (!muscleFilterSet.has(exercise.primaryMuscle)) continue
      } else {
        if (!exercise.muscles.some((m) => muscleFilterSet.has(m.name))) continue
      }
    }

    if (categoryFilterSet.size > 0 && !categoryFilterSet.has(exercise.category)) {
      continue
    }

    if (equipmentFilterSet.size > 0 && !exercise.equipment.some((eq) => equipmentFilterSet.has(eq))) {
      continue
    }

    if (filters.region && !exercise.regions.includes(filters.region)) {
      continue
    }

    // Text search
    if (!hasQuery) {
      results.push({ exercise, score: 0, matchedFields: [] })
      continue
    }

    const nameNorm = normalizeText(exercise.name)
    const nameCompact = compactText(exercise.name)
    const nameWords = nameNorm.split(' ').filter(Boolean)
    const idNorm = normalizeText(exercise.id)
    const idWords = idNorm.split(' ').filter(Boolean)
    const primaryNorm = normalizeText(exercise.primaryMuscle)
    const primaryWords = primaryNorm.split(' ').filter(Boolean)
    const musclesMeta = exercise.muscles.map((m) => {
      const norm = normalizeText(m.name)
      return { norm, words: norm.split(' ').filter(Boolean), share: m.share }
    })
    const categoryNorm = normalizeText(exercise.category)
    const categoryWords = categoryNorm.split(' ').filter(Boolean)
    const equipmentMeta = exercise.equipment.map((eq) => {
      const norm = normalizeText(eq)
      return { norm, words: norm.split(' ').filter(Boolean) }
    })
    const mistakesMeta = exercise.mistakes.map((m) => {
      const norm = normalizeText(m.label)
      return { norm, words: norm.split(' ').filter(Boolean) }
    })
    const regionsMeta = exercise.regions.map((r) => {
      const norm = normalizeText(r)
      return { norm, words: norm.split(' ').filter(Boolean) }
    })

    let totalScore = 0
    const matchedFields = new Set<string>()
    let allMatched = true

    for (const token of tokens) {
      const { score, field } = scoreTerm(
        token,
        nameNorm,
        nameWords,
        idNorm,
        idWords,
        primaryNorm,
        primaryWords,
        musclesMeta,
        categoryNorm,
        categoryWords,
        equipmentMeta,
        mistakesMeta,
        regionsMeta
      )
      if (score <= 0) {
        if (tokens.length === 1 && token.length >= 5 && isSubsequence(compactText(token), nameCompact)) {
          totalScore += 22
          matchedFields.add('name')
        } else {
          allMatched = false
          break
        }
      } else {
        totalScore += score
        if (field) matchedFields.add(field)
      }
    }

    if (!allMatched) continue

    // Exact / phrase bonuses (word-boundary safe for short queries)
    if (nameNorm === queryNorm || (queryCompact.length >= 4 && nameCompact === queryCompact)) {
      totalScore += 1000
    } else if (
      nameNorm.startsWith(queryNorm + ' ') ||
      (queryNorm.length >= 4 && nameNorm.startsWith(queryNorm))
    ) {
      totalScore += 320
    } else if (
      queryNorm.length >= 4 &&
      ` ${nameNorm} `.includes(` ${queryNorm} `)
    ) {
      totalScore += 200
    }

    // Gentle tie-breaker: shorter canonical names slightly preferred
    totalScore += Math.max(0, 20 - exercise.name.length * 0.2)

    results.push({
      exercise,
      score: totalScore,
      matchedFields: [...matchedFields],
    })
  }

  // Sort results
  const sortMode = filters.sort === 'relevance' && !hasQuery ? 'name-asc' : filters.sort
  results.sort((a, b) => {
    switch (sortMode) {
      case 'relevance':
        return b.score - a.score || a.exercise.name.localeCompare(b.exercise.name)
      case 'name-asc':
        return a.exercise.name.localeCompare(b.exercise.name)
      case 'name-desc':
        return b.exercise.name.localeCompare(a.exercise.name)
      case 'mistakes-desc':
        return (
          b.exercise.mistakes.length - a.exercise.mistakes.length ||
          a.exercise.name.localeCompare(b.exercise.name)
        )
      case 'duration-asc':
        return a.exercise.durationSec - b.exercise.durationSec || a.exercise.name.localeCompare(b.exercise.name)
      case 'duration-desc':
        return b.exercise.durationSec - a.exercise.durationSec || a.exercise.name.localeCompare(b.exercise.name)
      case 'muscle-asc':
        return (
          a.exercise.primaryMuscle.localeCompare(b.exercise.primaryMuscle) ||
          a.exercise.name.localeCompare(b.exercise.name)
        )
      default:
        return a.exercise.name.localeCompare(b.exercise.name)
    }
  })

  return results
}

/** Split text into matched and unmatched segments for search result highlighting. */
export function getHighlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const tokens = tokenizeQuery(query).filter((t) => t.length >= 2)
  if (!tokens.length) return [{ text, match: false }]

  // Also include alias expansion terms so e.g. "rdl" highlights "Romanian Deadlift"
  const expanded = new Set<string>()
  for (const t of tokens) {
    expanded.add(t)
    if (t.length <= 3) {
      for (const alias of ALIASES[t] ?? []) expanded.add(alias)
    }
  }

  const escaped = [...expanded]
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts: { text: string; match: boolean }[] = []
  let lastIndex = 0

  for (const match of text.matchAll(regex)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      parts.push({ text: text.slice(lastIndex, start), match: false })
    }
    parts.push({ text: match[0], match: true })
    lastIndex = start + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), match: false })
  }

  return parts.length ? parts : [{ text, match: false }]
}

/** Compute facet counts from a catalog array. */
export function computeFacets(exercises: Exercise[]): CatalogFacets {
  const muscles = new Map<string, number>()
  const primaryMuscles = new Map<string, number>()
  const categories = new Map<string, number>()
  const equipment = new Map<string, number>()
  const regions = new Map<string, number>()

  for (const e of exercises) {
    primaryMuscles.set(e.primaryMuscle, (primaryMuscles.get(e.primaryMuscle) ?? 0) + 1)
    for (const m of e.muscles) {
      muscles.set(m.name, (muscles.get(m.name) ?? 0) + 1)
    }
    categories.set(e.category, (categories.get(e.category) ?? 0) + 1)
    for (const eq of e.equipment) {
      equipment.set(eq, (equipment.get(eq) ?? 0) + 1)
    }
    for (const r of e.regions) {
      regions.set(r, (regions.get(r) ?? 0) + 1)
    }
  }

  const toSorted = (map: Map<string, number>) =>
    [...map.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))

  return {
    muscles: toSorted(muscles),
    primaryMuscles: toSorted(primaryMuscles),
    categories: toSorted(categories),
    equipment: toSorted(equipment),
    regions: toSorted(regions),
  }
}

/** Suggest related exercises sharing movement family, primary muscle, and equipment. */
export function getRelatedExercises(current: Exercise, all: Exercise[], limit = 8): Exercise[] {
  const currentMuscles = new Set(current.muscles.map((m) => m.name))
  const currentEquipment = new Set(current.equipment)

  return all
    .filter((candidate) => candidate.id !== current.id)
    .map((candidate) => {
      let score = 0
      if (candidate.set === current.set) score += 50
      if (candidate.primaryMuscle === current.primaryMuscle) score += 35
      for (const m of candidate.muscles) {
        if (currentMuscles.has(m.name)) score += 10 * m.share
      }
      for (const eq of candidate.equipment) {
        if (currentEquipment.has(eq)) score += 8
      }
      return { candidate, score }
    })
    .sort((a, b) => b.score - a.score || a.candidate.name.localeCompare(b.candidate.name))
    .slice(0, limit)
    .map((entry) => entry.candidate)
}
