// A slow connection is fine while bytes keep arriving. The same idle
// deadline covers a server that never sends headers or stops mid-body.
export async function readAsset(url, { idleMs } = {}) {
  const controller = idleMs ? new AbortController() : null
  let timer
  function stop() {
    clearTimeout(timer)
  }
  function progress() {
    stop()
    timer = setTimeout(() => controller.abort(), idleMs)
  }
  if (controller) progress()
  try {
    const response = await fetch(url, { signal: controller?.signal })
    if (!response.ok) throw Error('Missing campus asset')
    if (!controller || !response.body) {
      stop()
      return response
    }
    progress()
    const stream = new TransformStream({
      transform(chunk, sink) {
        progress()
        sink.enqueue(chunk)
      },
    })
    // pipeTo forwards errors to the reader, including a timeout abort.
    response.body.pipeTo(stream.writable, { signal: controller.signal }).then(stop, stop)
    return new Response(stream.readable, { headers: response.headers })
  } catch (error) {
    stop()
    throw error
  }
}
