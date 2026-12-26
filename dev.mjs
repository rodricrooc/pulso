import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

// Selecciona el entorno virtual según Windows o sistemas Unix.
const python = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python'
if (!existsSync(python)) throw Error('Crea el entorno .venv siguiendo README.md')

// Inicia Python en 8100 y Next en 3100 con sus mensajes en la misma terminal.
const api = spawn(python, ['-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', '8100', '--no-access-log'], { stdio: 'inherit' })
const web = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', '3100'], { stdio: 'inherit' })

let stopping = false
/**
 * Cierra los procesos que este lanzador creó y conserva el código de salida.
 * La bandera stopping evita intentar cerrarlos dos veces al recibir eventos de ambos procesos.
 */
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code ?? 1
  for (const child of [api, web]) if (child.exitCode === null) child.kill()
}
for (const child of [api, web]) {
  child.on('error', err => { console.error(err.message); stop(1) })
  child.on('exit', stop)
}
// Ctrl+C solicita el cierre de los dos servidores.
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
