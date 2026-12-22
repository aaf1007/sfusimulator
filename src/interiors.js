// Map, search, routes and game objectives all hold references to these
// rooms. Fill them in place so a pin survives the first visit to a building.
export function attachInteriors(plans, details) {
  for (const [key, extra] of Object.entries(details)) {
    const plan = plans[key]
    if (
      !plan ||
      extra.rooms.length !== plan.rooms.length ||
      extra.rooms.some((r, i) => r.id !== plan.rooms[i].id)
    )
      throw Error('Interior data does not match the map')
  }
  for (const [key, { rooms, ...floor }] of Object.entries(details)) {
    const plan = plans[key]
    Object.assign(plan, floor)
    rooms.forEach((detail, i) => Object.assign(plan.rooms[i], detail))
  }
}

export function buildingStore({ plans, read, prepare, loaded, clock = () => performance.now() }) {
  const pending = new Map(),
    retryAfter = new Map(),
    complete = new Set()
  function ready(level) {
    return !level || !read || plans[level]?.outdoor || complete.has(plans[level]?.code)
  }
  function load(level) {
    if (ready(level)) return Promise.resolve()
    const code = plans[level]?.code
    if (!code) return Promise.reject(Error('Unknown campus floor'))
    if (pending.has(code)) return pending.get(code)
    const operation = Promise.all([read(code), prepare?.(code)])
      .then(([details]) => {
        const floors = Object.keys(plans).filter(
          (key) => plans[key].code === code && !plans[key].outdoor,
        )
        if (
          floors.length !== Object.keys(details).length ||
          floors.some((key) => !Object.hasOwn(details, key))
        )
          throw Error('Incomplete building')
        attachInteriors(plans, details)
        loaded?.(code)
        complete.add(code)
        retryAfter.delete(code)
      })
      .catch((error) => {
        retryAfter.set(code, clock() + 15000)
        throw error
      })
      .finally(() => pending.delete(code))
    pending.set(code, operation)
    return operation
  }
  // Entrances can stay in view for many frames. Avoid retry storms after
  // a failed preview, while letting an explicit visit retry immediately.
  function warm(level) {
    if (ready(level)) return
    const code = plans[level]?.code
    if (pending.has(code)) return pending.get(code)
    if (!code || clock() < (retryAfter.get(code) ?? 0)) return
    const request = load(level)
    request.catch(() => {})
    return request
  }
  return { ready, load, warm }
}
