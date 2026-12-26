// React ejecuta el estado y los eventos de esta página en el navegador.
'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Star, Plus, UsersRound, LayoutGrid, Search, Trash2, CirclePlay, ArrowRight, Camera, Music2, ChartNoAxesColumn, Image as ImageIcon, Shield, Ellipsis } from 'lucide-react'

const networks = { instagram: 'Instagram', tiktok: 'TikTok' }
const panel = '/panel/index.html'

/**
 * Centraliza las solicitudes HTTP al servidor Python a través de Next.js.
 * GET consulta datos sin caché. POST y DELETE modifican favoritos. La respuesta 204 no tiene JSON.
 * Los errores de validación de FastAPI se convierten en mensajes legibles para la interfaz.
 */
async function request(path, body, method = 'POST') {
  const response = await fetch('/api/' + path, body === undefined && method !== 'DELETE'
    ? { cache: 'no-store' }
    : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (response.status === 204) return
  const result = await response.json().catch(() => null)
  if (!response.ok) throw Error(typeof result?.detail === 'string' ? result.detail : 'No se pudo completar la solicitud. Revisa los datos y la conexión local.')
  return result
}

/**
 * Construye un enlace al panel conservado. Codifica el usuario para la URL y selecciona la pestaña de su red.
 * La búsqueda local no abre el proveedor de contenido hasta que el usuario pulsa Ver contenido.
 */
function profile(network, username) {
  return panel + '?user=' + encodeURIComponent(username) + (network === 'instagram' ? '#historias' : '#tiktok')
}

/**
 * Pantalla de favoritos. React conserva el estado visible mientras SQLite almacena los registros en el equipo.
 * Un valor null en items representa una carga pendiente. Una lista vacía representa una respuesta sin favoritos.
 */
function Favorites() {
  // items contiene los registros de Python. filter y query controlan la búsqueda visible.
  // busy bloquea envíos simultáneos y removed conserva la última eliminación para deshacer.
  const [items, setItems] = useState(null)
  const [network, setNetwork] = useState('instagram')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [removed, setRemoved] = useState(null)

  // Consulta al montar y restaurar. La limpieza evita suscripciones duplicadas.
  useEffect(() => {
    let mounted = true
    /**
     * Vuelve a consultar la lista cuando se abre o restaura la página.
     * La bandera mounted evita actualizar un componente que ya se desmontó.
     */
    function refresh() {
      request('favorites').then(data => { if (mounted) setItems(data) })
        .catch(() => { if (mounted) setError('No se pudo cargar la lista. Comprueba que Python esté activo y recarga.') })
    }
    refresh()
    window.addEventListener('pageshow', refresh)
    return () => { mounted = false; window.removeEventListener('pageshow', refresh) }
  }, [])

  /**
   * Ejecuta un alta o una eliminación y actualiza la lista solo después de la respuesta del servidor.
   * Conserva el registro eliminado para permitir deshacer. El bloque finally libera el formulario incluso si falla la petición.
   */
  async function change(item, remove = false) {
    setBusy(true)
    setError('')
    try {
      if (remove) {
        await request('favorites/' + item.id, undefined, 'DELETE')
        setItems(list => list.filter(entry => entry.id !== item.id))
        setRemoved(item)
      } else {
        const saved = await request('favorites', { network: item.network, username: item.username })
        setItems(list => [saved, ...list])
        setRemoved(null)
        setFilter('all')
        setQuery('')
      }
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  // Combina los filtros sin modificar los favoritos guardados en SQLite.
  const visible = items?.filter(item => (filter === 'all' || item.network === filter) &&
    item.username.includes(query.trim().replace(/^@/, '').toLowerCase()))
  return <>
    <section className="panel collection">
    <div className="heading"><h2>Cuentas guardadas <span className="count">{items?.length ?? '…'}</span></h2>
      <button className="btn" aria-expanded={adding} onClick={()=>setAdding(value=>!value)}><Plus/>{adding?'Cerrar':'Añadir'}</button></div>
    {adding && <form className="add" onSubmit={async e => {
      e.preventDefault()
      const input = e.currentTarget.elements.username
      if (await change({ network, username: input.value.trim() })) setAdding(false)
    }}>
      <label>Red social<select value={network} onChange={e => setNetwork(e.target.value)}>
        {Object.entries(networks).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Nombre de usuario<input name="username" autoCapitalize="none" autoComplete="off" required maxLength={31} placeholder="@usuario" /></label>
      <button className="primary" disabled={busy || !items}><Plus/> Guardar</button>
    </form>}
    {error && <p role="alert">{error}</p>}
    {removed && <div className="undo" role="status">Quitaste a @{removed.username} de {networks[removed.network]}.
      <button disabled={busy} onClick={() => change(removed)}>Deshacer</button></div>}
    {items?.length > 0 && <div className="tools filters">
      <div className="tabs">{Object.entries({all:'Todas', ...networks}).map(([id, title]) =>
        <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{title}
          <span>{items?.filter(item => id === 'all' || item.network === id).length ?? '–'}</span></button>)}</div>
      <label className="search"><Search/><input type="search" aria-label="Buscar favoritos" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar en favoritos"/></label>
    </div>}
    {/* El id de SQLite identifica cada fila y su operación de eliminación. */}
    <section className="card list" aria-label="Cuentas guardadas">
      {!visible?.length && <div className="empty"><Star/><h2>{!items ? (error ? 'Lista no disponible' : 'Cargando…') : items.length ? 'Sin coincidencias' : 'Aún no tienes favoritos'}</h2>
        <p>{items && (items.length ? 'Prueba con otro nombre o red social.' : 'Añade una cuenta o toca la estrella en su perfil.')}</p></div>}
      {visible?.map(item => <article key={item.id}>
        <span className="avatar">{item.username[0].toUpperCase()}</span>
        <div className="name"><b>@{item.username}</b><small>{networks[item.network]}</small></div>
        <a className="view" href={profile(item.network,item.username)}>Ver perfil <ArrowUpRight/></a>
        <button className="remove" disabled={busy} aria-label={'Quitar @'+item.username+' de '+networks[item.network]} onClick={() => change(item,true)}><Trash2/></button>
      </article>)}
    </section>
    </section>
  </>
}

/**
 * Formulario de comparación. Envía las listas a Python y muestra el resultado de esta consulta.
 * Los nombres se mantienen en memoria. Editar el formulario descarta el resultado anterior para evitar confusiones.
 */
function Compare() {
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  /**
   * Recoge los campos con FormData y solicita las diferencias al backend.
   * Limpia resultados y errores previos. La bandera busy impide enviar de nuevo mientras se procesa.
   */
  async function compare(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setResult(null)
    try { setResult(await request('compare', Object.fromEntries(new FormData(e.currentTarget)))) }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <>
    <form className="panel compareForm" onSubmit={compare} onChange={() => setResult(null)}>
      <fieldset disabled={busy}>
        <label>Seguidores anteriores<textarea name="before" placeholder="@luna, @sol" required/></label>
        <label>Seguidores actuales<textarea name="after" placeholder="@sol, @mar" required/></label>
        <label>Seguidos (opcional)<textarea name="following" placeholder="@luna, @mar"/></label>
      </fieldset>
      <div className="tools"><small>Separa los usuarios por comas o saltos de línea. Las listas se procesan sin guardarse.</small>
        <button className="primary" disabled={busy}>Comparar <ArrowRight/></button></div>
    </form>
    {error && <p role="alert">{error}</p>}
    {result && <section aria-live="polite">
      <p>{result.total} seguidores actuales. Un cambio de nombre o una cuenta desactivada también pueden aparecer como baja.</p>
      <div className="results">{Object.entries({lost:'Posibles bajas',gained:'Nuevos seguidores',oneWay:'No te siguen de vuelta'}).map(([key,title]) =>
        result[key] && <div className="panel" key={key}><h2>{title} · {result[key].length}</h2>
          {result[key].map(name => <a key={name} href={profile('instagram',name)}>@{name} <ArrowUpRight/></a>)}</div>)}</div>
    </section>}
    <footer><a href={panel+'#conexiones'}>Comparar archivos de Instagram <ArrowUpRight/></a></footer>
  </>
}


/** La red elegida acompaña al nombre hasta el visor. Un enlace completo identifica su propia red. */
function ProfileSearch() {
  const [network, setNetwork] = useState('instagram')
  function submit(event) {
    event.preventDefault()
    const raw = event.currentTarget.elements.profile.value.trim()
    if (!raw) return
    const url = raw.match(/^(?:https?:\/\/)?(?:(?:www|m)\.)?(instagram|tiktok)\.com\//i)
    window.location.assign(profile(url ? url[1].toLowerCase() : network, raw))
  }
  return <section className="studioHero">
    <div className="heroBody">
      <div className="networks" role="group" aria-label="Red del perfil">{Object.entries(networks).map(([id,title]) =>
        <button key={id} aria-pressed={network===id} onClick={()=>setNetwork(id)}>{id==='instagram'?<Camera/>:<Music2/>}{title}</button>)}</div>
      <h2>Buscar perfiles</h2>
      <form className="heroSearch" onSubmit={submit}>
        <Search aria-hidden="true"/><input name="profile" aria-label="Usuario o enlace del perfil" placeholder="@usuario o enlace" required pattern=".*\S.*" maxLength={500} autoCapitalize="none" spellCheck={false}/>
        <button className="btn primary">Buscar <ArrowRight/></button>
      </form>
    </div>
  </section>
}

const destinations = [
  ['/', 'Favoritos', Star], [panel+'#historias','Historias',CirclePlay],
  [panel+'#conexiones','Conexiones',UsersRound], [panel+'#resumen','Resumen',LayoutGrid],
  [panel+'#audiencia','Audiencia',ChartNoAxesColumn], [panel+'#contenido','Contenido',ImageIcon],
  [panel+'#privacidad','Privacidad',Shield]
]

/** El menú secundario conserva toda la navegación en teléfonos, sin encoger los iconos. */
function Sidebar({compare}) {
  function link([href,label,Icon]) {
    return <a key={href} href={href} aria-current={href==='/'&&!compare?'page':undefined}><Icon/><span>{label}</span></a>
  }
  return <header><div className="top">
    <div className="brandRow"><a className="brand" href="/"><img src="/panel/pulso.svg" alt="" width="29" height="29"/>Pulso</a></div>
    <nav aria-label="Principal"><small>Espacio de trabajo</small>{destinations.slice(0,3).map(link)}
      <small>Análisis</small>{destinations.slice(3,4).map(link)}
      <div className="navDesktop">{destinations.slice(4).map(link)}</div>
      <details className="navMore"><summary><Ellipsis/><span>Más</span></summary><div>{destinations.slice(4).map(link)}</div></details>
    </nav>
  </div></header>
}

export default function Home() {
  const [compare, setCompare] = useState(false)
  useEffect(() => {
    // El fragmento permite compartir la comparación y volver con el botón Atrás.
    const syncView = () => setCompare(window.location.hash === '#comparar')
    syncView()
    try { document.documentElement.dataset.theme = localStorage.getItem('pulso.noir.theme') || 'dark' } catch {}
    window.addEventListener('hashchange',syncView)
    return () => window.removeEventListener('hashchange',syncView)
  }, [])
  return <><Sidebar compare={compare}/><main className="wrap workspaceHome">
    <div className="title"><h1>{compare?'Comparar seguidores':'Favoritos'}</h1>
      <a className="btn" href={compare?'#favoritos':'#comparar'}>{compare?<Star/>:<UsersRound/>}{compare?'Favoritos':'Comparar listas'}</a></div>
    {compare ? <Compare/> : <><ProfileSearch/><Favorites/></>}
  </main></>
}
