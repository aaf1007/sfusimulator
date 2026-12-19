import { countEvent, hosted } from './online-api.js'
import './panels.css'
import './site.css'
import './tour.css'
const progress = (value, title) => {
  document.querySelector('#progress i').style.width = value + '%'
  document.getElementById('load-text').textContent = title
}
progress(19, 'Loading Burnaby Mountain…')
import('./main.js')
  .then((m) => m.boot(progress))
  .then(() => countEvent('ready'))
  .catch((error) => {
    countEvent(error.message?.toLowerCase().includes('webgl') ? 'webgl' : 'boot')
    console.error(error)
    progress(
      100,
      error.message?.toLowerCase().includes('webgl')
        ? 'This campus needs WebGL 2. Enable hardware acceleration or try a current browser.'
        : 'The campus could not load. Please reopen this file or reload the page.',
    )
    const loading = document.getElementById('loading')
    loading.hidden = false
    if (hosted) {
      const link = document.createElement('a')
      link.href = '/feedback'
      link.textContent = 'Report a loading problem'
      loading.append(link)
    }
  })
