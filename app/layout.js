// Este layout envuelve cada página con la apariencia global.
import '../dist/style.css'
import '../dist/studio.css'
import './style.css'

// Define título e icono de la pestaña del navegador.
export const metadata = { title: 'Pulso · Mi espacio', icons: { icon: '/panel/pulso.svg' } }

// children es la página actual. El idioma ayuda a las tecnologías de asistencia.
export default function Layout({ children }) {
  return <html lang="es-CL" data-theme="dark"><body>{children}</body></html>
}
