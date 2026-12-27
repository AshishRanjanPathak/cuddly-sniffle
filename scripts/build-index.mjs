import { mkdirSync, openSync, readFileSync, readSync, closeSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const DATA_DIR = path.join(ROOT, 'public', 'data')
const OUT_DIR = path.join(ROOT, 'src', 'data')
const OUT_FILE = path.join(OUT_DIR, 'exercises-index.json')

const SET_TO_CATEGORY = {
  a_squat: 'Squats',
  b_lunge: 'Lunges',
  c_legs: 'Legs & Machines',
  c_pull: 'Arms',
  d_hinge: 'Hinge & Deadlifts',
  e_glutes: 'Glutes & Hips',
  f_bench: 'Chest & Bench',
  g_push: 'Push-ups & Dips',
  h_press: 'Overhead Press',
  i_raise: 'Delts & Raises',
  j_arms: 'Arms',
  k_rows: 'Rows',
  l_pulls: 'Pull-ups & Pulldowns',
  m_core: 'Core & Abs',
  n_power: 'Power & Olympic',
  p_straps: 'Cables & Bands',
  q_mobility: 'Mobility & Stretch',
  r_cardio: 'Cardio & Conditioning',
}

function readClipHeader(id) {
  const filePath = path.join(DATA_DIR, 'clips', `${id}-male.bin`)
  const fd = openSync(filePath, 'r')
  try {
    const prefix = Buffer.alloc(8)
    readSync(fd, prefix, 0, 8, 0)
    const headerEnd = prefix.readUInt32LE(4)
    const headerBuf = Buffer.alloc(headerEnd - 8)
    readSync(fd, headerBuf, 0, headerEnd - 8, 8)
    return JSON.parse(headerBuf.toString('utf8'))
  } finally {
    closeSync(fd)
  }
}

function detectEquipment(exercise, header) {
  const tags = new Set()
  const name = exercise.name.toLowerCase()
  const prop = header.prop ?? ''
  const pieces = (header.pieces ?? []).map((p) => p[0])

  if (header.water) {
    tags.add('Pool / Water')
  }

  // Moving props from the clip header
  if (prop) {
    if (prop.startsWith('bar') || prop === 'cambered') tags.add('Barbell')
    else if (prop === 'trapbar') tags.add('Trap Bar')
    else if (prop === 'ez') tags.add('EZ Bar')
    else if (prop.includes('dumbbell')) tags.add('Dumbbell')
    else if (prop.includes('kettlebell') || prop === 'swing-bell-R') tags.add('Kettlebell')
    else if (prop === 'medball') tags.add('Medicine Ball')
    else if (prop.includes('plate')) tags.add('Weight Plate')
    else if (prop === 'backpack') tags.add('Backpack')
  }

  // Stationary gym3d pieces from the clip header
  for (const piece of pieces) {
    if (piece.includes('bench')) tags.add('Bench')
    if (piece.includes('cable')) tags.add('Cable')
    if (piece.includes('smith')) tags.add('Smith Machine')
    if (piece.includes('treadmill') || piece.includes('rower') || piece.includes('air-bike') || piece.includes('stair-climber')) {
      tags.add('Cardio Machine')
    }
    if (
      piece.includes('leg-press') ||
      piece.includes('leg-extension') ||
      piece.includes('leg-curl') ||
      piece.includes('hack-squat') ||
      piece.includes('pendulum') ||
      piece.includes('lat-pulldown') ||
      piece.includes('shoulder-press') ||
      piece.includes('biceps-curl') ||
      piece.includes('triceps-extension') ||
      piece.includes('ab-crunch') ||
      piece.includes('iso-')
    ) {
      tags.add('Machine')
    }
  }

  // Name heuristics for procedural equipment stored inside `stationary` or `parts`
  if (/\bcable\b|\bpulldown\b|\bpushdown\b|\bface pull\b/.test(name)) tags.add('Cable')
  if (/\bband\b|\bbanded\b/.test(name)) tags.add('Resistance Band')
  if (/\bsuspension\b|\btrx\b|\bring\b|\brings\b/.test(name)) tags.add('Rings / Straps')
  if (/\bbarbell\b|\bback squat\b|\bfront squat\b|\bgood morning\b|\bclean\b|\bsnatch\b|\bthruster\b|\bdeadlift\b/.test(name)) {
    if (!/\bdumbbell\b|\bkettlebell\b|\btrap bar\b|\bsmith\b|\bbodyweight\b|\bsingle leg\b/.test(name) && (prop.startsWith('bar') || /\bbarbell\b/.test(name))) {
      tags.add('Barbell')
    }
  }
  if (/\bdumbbell\b/.test(name)) tags.add('Dumbbell')
  if (/\bkettlebell\b/.test(name)) tags.add('Kettlebell')
  if (/\bez bar\b|\bez-bar\b/.test(name)) tags.add('EZ Bar')
  if (/\btrap bar\b/.test(name)) tags.add('Trap Bar')
  if (/\bsmith\b/.test(name)) tags.add('Smith Machine')
  if (/\bbench\b|\bstep-up\b|\bstep up\b|\bbox\b/.test(name)) {
    if (/\bbench\b/.test(name)) tags.add('Bench')
    if (/\bbox\b/.test(name)) tags.add('Plyo Box')
  }
  if (/\bpull-up\b|\bpullup\b|\bchin-up\b|\bchinup\b|\bmuscle-up\b|\bhanging\b|\bdead hang\b/.test(name)) {
    tags.add('Pull-up Bar')
  }
  if (/\bdip\b|\bdips\b/.test(name) && !/\bhip dip\b/.test(name)) {
    tags.add('Dip Bar / Bench')
  }
  if (/\blandmine\b/.test(name)) tags.add('Landmine')
  if (/\bsled\b/.test(name)) tags.add('Sled')
  if (/\bbattle rope\b|\brope\b/.test(name)) tags.add('Rope')
  if (/\bfoam roll/.test(name)) tags.add('Foam Roller')
  if (/\bmedicine ball\b|\bmed ball\b|\bslam ball\b|\bwall ball\b/.test(name)) tags.add('Medicine Ball')
  if (/\bstability ball\b|\bswiss ball\b|\bexercise ball\b|\bball\b/.test(name) && !tags.has('Medicine Ball')) {
    tags.add('Stability Ball')
  }
  if (/\bmachine\b/.test(name) && !tags.has('Cardio Machine')) tags.add('Machine')
  if (/\bplate\b/.test(name)) tags.add('Weight Plate')
  if (/\btreadmill\b|\brower\b|\browing\b|\bbike\b|\bcycling\b|\belliptical\b|\bstair\b|\bski erg\b/.test(name)) {
    if (!/\bdumbbell\b|\bbarbell\b|\bcable\b|\bbent-over\b|\binverted\b|\bseated row\b|\bt-bar\b/.test(name)) {
      tags.add('Cardio Machine')
    }
  }
  if (/\bjump rope\b/.test(name)) tags.add('Jump Rope')
  if (/\bab wheel\b|\bwheel rollout\b/.test(name)) tags.add('Ab Wheel')
  if (/\bbodyweight\b/.test(name)) tags.add('Bodyweight')

  if (tags.size === 0) {
    if (!header.prop && pieces.length === 0 && !header.water) {
      tags.add('Bodyweight')
    } else {
      tags.add('Other')
    }
  }

  return [...tags].sort()
}

const catalog = JSON.parse(readFileSync(path.join(DATA_DIR, 'catalog.json'), 'utf8'))

const enriched = catalog.map((e) => {
  const header = readClipHeader(e.id)
  const muscles = [...e.muscles]
  const primaryMuscle = muscles[0]?.name ?? 'Full Body'
  const equipment = detectEquipment(e, header)
  const regions = [...new Set((e.mistakes ?? []).map((m) => m.region).filter(Boolean))].sort()
  const durationSec = Number((e.frames / Math.max(1, e.fps)).toFixed(1))

  return {
    id: e.id,
    name: e.name,
    muscles,
    primaryMuscle,
    mistakes: e.mistakes ?? [],
    frames: e.frames,
    fps: e.fps,
    durationSec,
    set: e.set,
    category: SET_TO_CATEGORY[e.set] ?? 'Other',
    equipment,
    regions,
    hasWater: Boolean(header.water),
    hasEquipment: Boolean(header.prop || (header.pieces && header.pieces.length > 0)),
    stepCount: header.steps?.length ?? 0,
  }
})

mkdirSync(OUT_DIR, { recursive: true })
writeFileSync(OUT_FILE, JSON.stringify(enriched))

// Print quick summary
const catCounts = new Map()
const eqCounts = new Map()
for (const e of enriched) {
  catCounts.set(e.category, (catCounts.get(e.category) ?? 0) + 1)
  for (const eq of e.equipment) eqCounts.set(eq, (eqCounts.get(eq) ?? 0) + 1)
}
console.log(`Generated ${OUT_FILE} (${enriched.length} exercises, ${(Buffer.byteLength(JSON.stringify(enriched)) / 1024).toFixed(1)} KB)`)
console.log('Categories:', [...catCounts.entries()].sort((a, b) => b[1] - a[1]))
console.log('Equipment:', [...eqCounts.entries()].sort((a, b) => b[1] - a[1]))
