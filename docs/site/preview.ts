import { Tvist } from '../../src/index'
import { loadDemoSource } from './demo-source'
import './preview.css'

function syncTheme(): void {
  document.documentElement.dataset.theme = localStorage.getItem('tvist-theme') === 'dark' ? 'dark' : 'light'
}
syncTheme()
window.addEventListener('storage', syncTheme)

const id = new URLSearchParams(location.search).get('id') || ''
const scripts = import.meta.glob('./demos/*/script.js')
const script = scripts[`./demos/${id}/script.js`]
const target = document.querySelector<HTMLElement>('#preview')!

async function mountPreview(): Promise<void> {
  const [html, css] = await Promise.all([
    loadDemoSource(id, 'markup.html'),
    loadDemoSource(id, 'style.css'),
  ])
  if (!html || !script) {
    target.textContent = 'Демонстрация не найдена.'
    return
  }

  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  target.innerHTML = html
  Object.assign(window, { TvistV1: Tvist })
  await script()
}

void mountPreview().catch((error: unknown) => {
  target.insertAdjacentHTML('beforeend', '<p class="preview-error">Не удалось запустить демонстрацию.</p>')
  console.error(error)
})
