const sources = import.meta.glob<string>('./demos/*/{markup.html,style.css,script.js}', {
  query: '?raw',
  import: 'default',
})

export async function loadDemoSource(id: string, file: 'markup.html' | 'style.css' | 'script.js'): Promise<string> {
  return (await sources[`./demos/${id}/${file}`]?.()) ?? ''
}
