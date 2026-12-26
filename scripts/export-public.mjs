// Prepara una copia pública con código versionado, sin historial ni datos de este equipo.
// El destino debe ser nuevo. Esta herramienta no sobrescribe carpetas existentes.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, resolve, relative } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const destination = resolve(root, '..', 'pulso-public')
if (existsSync(destination)) throw Error('La carpeta pulso-public ya existe. Elige otra carpeta vacía para exportar.')
const files = execFileSync('git', ['ls-files', '-z'], { cwd: root }).toString().split('\0').filter(Boolean)

// Lista de exclusión adicional. gitignore no elimina archivos ya registrados en Git.
const allowed = files.filter(file => !file.startsWith('.openai/') && !file.endsWith('.jpg') &&
  !['AGENTS.md', 'CLAUDE.md'].includes(file))
for (const file of allowed) {
  const target = resolve(destination, file)
  if (relative(destination, target).startsWith('..')) throw Error('Ruta fuera de la carpeta de exportación')
  mkdirSync(dirname(target), { recursive: true })
  let content = readFileSync(resolve(root, file))
  // La copia pública utiliza el mismo gráfico para las fotografías de demostración.
  if (file === 'dist/app.js') content = Buffer.from(content.toString().replaceAll('${p.pic}.jpg', 'demo.svg').replaceAll('0.jpg', 'demo.svg'))
  writeFileSync(target, content)
}
writeFileSync(resolve(destination, 'dist/demo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#202522"/><circle cx="610" cy="150" r="60" fill="#7f9b8c"/><path d="M0 600V460L230 210l220 250 120-135 230 240v35" fill="#405d4d"/></svg>')
writeFileSync(resolve(destination, 'PUBLICACION.md'), '# Copia pública de Pulso\n\nCódigo de desarrollo local con comentarios en español. Se omitieron los metadatos privados de publicación y se reemplazaron las fotografías de demostración por un SVG neutro. La copia tiene historial independiente. Bases de datos, credenciales y dependencias instaladas quedan fuera.\n')
console.log('Copia preparada en', destination, 'con', allowed.length + 2, 'archivos.')
