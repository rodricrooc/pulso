// Este layout envuelve cada página con la apariencia global.
import './style.css'

// Define título e icono de la pestaña del navegador.
export const metadata = { title: 'Pulso · Mi espacio', icons: { icon: '/panel/pulso.svg' } }

// children es la página actual. El idioma ayuda a las tecnologías de asistencia.
export default function Layout({ children }) {
  return <html lang="es-CL"><body>{children}</body></html>
}
