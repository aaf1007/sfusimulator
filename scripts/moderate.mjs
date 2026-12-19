// Operator-only tooling. The site and the packaged game never contain this key.
const [action, number] = process.argv.slice(2)
const key = process.env.MODERATOR_KEY
if (!process.env.CAMPUS_SITE || !key)
  throw Error('Set CAMPUS_SITE and MODERATOR_KEY before running this command.')
const site = new URL(process.env.CAMPUS_SITE)
if (
  site.protocol !== 'https:' &&
  !(site.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(site.hostname))
)
  throw Error('Use HTTPS or a local Worker.')
if (
  ![
    'capacity',
    'feedback',
    'remove-feedback',
    'reports',
    'metrics',
    'board',
    'suspend',
    'restore',
    'dismiss',
  ].includes(action)
)
  throw Error(
    'Choose capacity, feedback, remove-feedback, reports, metrics, board, suspend, restore or dismiss.',
  )
const body = { action }
if (action === 'feedback' && number !== undefined) {
  if (!/^[1-9]\d*$/.test(number) || !Number.isSafeInteger(+number))
    throw Error('Provide a valid nextBefore value.')
  body.before = Number(number)
}
if (action === 'remove-feedback') {
  if (!/^[1-9]\d*$/.test(number) || !Number.isSafeInteger(+number))
    throw Error('Provide a feedback number.')
  body.id = Number(number)
}
if (['board', 'suspend', 'restore', 'dismiss'].includes(action)) {
  if (!/^[1-9]\d*$/.test(number) || !Number.isSafeInteger(+number))
    throw Error('Provide a report number.')
  body.id = Number(number)
}
const res = await fetch(new URL('/api/review', site.origin), {
  method: 'POST',
  redirect: 'error',
  signal: AbortSignal.timeout(12000),
  headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
if (!res.ok) throw Error('Review failed (' + res.status + '). Check the site, key and request.')
const data = await res.json()
if (action === 'board') {
  const { renderEvidence } = await import('./render-evidence.mjs')
  const { at, key, strokes, aspect } = data.board
  const file = await renderEvidence({ strokes, aspect })
  console.log(JSON.stringify({ file, key, shared: new Date(at).toISOString() }, null, 2))
} else {
  for (const row of data.rows || []) {
    if (row.evidence) row.evidence = JSON.parse(row.evidence)
    if (row.evidence?.board) {
      const { key, at, strokes } = row.evidence.board
      row.evidence.board = { key, shared: new Date(at).toISOString(), strokeCount: strokes.length }
    }
    if (row.created) row.created = new Date(row.created).toISOString()
    if (row.day) row.day = new Date(row.day * 86400000).toISOString().slice(0, 10)
  }
  console.log(JSON.stringify(data, null, 2))
}
