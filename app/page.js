// React ejecuta el estado y los eventos de esta página en el navegador.
'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Star, Plus, UsersRound, LayoutGrid, Search, Trash2, CirclePlay, ArrowRight, Check } from 'lucide-react'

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
    <form className="card add" onSubmit={async e => {
      e.preventDefault()
      const input = e.currentTarget.elements.username
      if (await change({ network, username: input.value.trim() })) input.value = ''
    }}>
      <label>Red social<select value={network} onChange={e => setNetwork(e.target.value)}>
        {Object.entries(networks).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Nombre de usuario<input name="username" autoCapitalize="none" autoComplete="off" required maxLength={31} placeholder="@usuario" /></label>
      <button className="primary" disabled={busy || !items}><Plus/> Guardar</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {removed && <div className="undo" role="status">Quitaste a @{removed.username} de {networks[removed.network]}.
      <button disabled={busy} onClick={() => change(removed)}>Deshacer</button></div>}
    <div className="tools">
      <div className="tabs">{Object.entries({all:'Todas', ...networks}).map(([id, title]) =>
        <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{title}
          <span>{items?.filter(item => id === 'all' || item.network === id).length ?? '–'}</span></button>)}</div>
      <label className="search"><Search/><input type="search" aria-label="Buscar favoritos" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar en favoritos"/></label>
    </div>
    {/* El id de SQLite identifica cada fila y su operación de eliminación. */}
    <section className="card list" aria-label="Cuentas guardadas">
      {!visible?.length && <div className="empty"><Star/><h2>{!items ? (error ? 'Lista no disponible' : 'Cargando…') : items.length ? 'Sin coincidencias' : 'Tu primera cuenta'}</h2>
        <p>{items && (items.length ? 'Prueba con otro nombre o red social.' : 'Guarda un usuario para abrir sus historias y publicaciones desde aquí.')}</p></div>}
      {visible?.map(item => <article key={item.id}>
        <span className="avatar">{item.username[0].toUpperCase()}</span>
        <div className="name"><b>@{item.username}</b><small>{networks[item.network]}</small></div>
        <a className="view" href={profile(item.network,item.username)}>Ver perfil <ArrowUpRight/></a>
        <button className="remove" disabled={busy} aria-label={'Quitar @'+item.username+' de '+networks[item.network]} onClick={() => change(item,true)}><Trash2/></button>
      </article>)}
    </section>
    <footer>Los favoritos se guardan en este equipo. Pulso no comprueba si el usuario existe.</footer>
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
    <form className="card compare" onSubmit={compare} onChange={() => setResult(null)}>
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
        result[key] && <div className="card" key={key}><h2>{title} · {result[key].length}</h2>
          {result[key].map(name => <a key={name} href={profile('instagram',name)}>@{name} <ArrowUpRight/></a>)}</div>)}</div>
    </section>}
    <footer><a href={panel+'#conexiones'}>Comparar archivos de Instagram <ArrowUpRight/></a></footer>
  </>
}

/**
 * Componente principal de la página. Decide entre Favoritos y Comparar sin cambiar de ruta.
 * Los enlaces a Resumen e Historias llevan al panel conservado durante la migración.
 */

/**
 * Busca un usuario exacto sin tener que guardarlo como favorito.
 * La pantalla de destino valida y normaliza la entrada según la red seleccionada.
 */
function ProfileSearch() {
  const [network, setNetwork] = useState('instagram')
  return <section className="card profileSearch" aria-label="Buscar perfiles">
    <h2>Buscar perfiles</h2>
    <form className="add" onSubmit={event => {
      event.preventDefault()
      window.location.assign(profile(network, event.currentTarget.elements.profile.value.trim()))
    }}>
      <label>Buscar en<select value={network} onChange={event => setNetwork(event.target.value)}>
        {Object.entries(networks).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
      </select></label>
      <label>Usuario o enlace del perfil<input name="profile" required maxLength={500} placeholder="@usuario o enlace de perfil" autoCapitalize="none" spellCheck={false}/></label>
      <button className="primary"><Search/> Buscar perfil</button>
    </form>
    <small>Busca por usuario exacto. El contenido público depende de la disponibilidad del visor.</small>
  </section>
}

export default function Home() {
  const [compare, setCompare] = useState(false)
  return <>
    <header><nav>
      <a className="brand" href="/"><img alt="" width="32" height="32" src="/panel/pulso.svg"/>Pulso</a>
      <a href={panel+'#resumen'}><LayoutGrid/>Resumen</a>
      <button aria-pressed={!compare} onClick={() => setCompare(false)}><Star/>Favoritos</button>
      <button aria-pressed={compare} onClick={() => setCompare(true)}><UsersRound/>Comparar</button>
      <a href={panel+'#historias'}><CirclePlay/>Historias</a>
    </nav></header>
    <main>
      <div className="intro">
        <div className="dots" aria-hidden="true">{Array.from({length:30},(_,i) =>
          <i key={i} style={{transform:'translateY('+Math.round(Math.sin(i/5)*17)+'px) rotate('+(i-15)*1.3+'deg)'}}/>)}</div>
        <small><Check/> Espacio local</small>
        <h1>{compare ? 'Comparar seguidores' : 'Mis favoritos'}</h1>
        <p>{compare ? 'Descubre qué cambió entre dos listas de Instagram.' : 'Instagram y TikTok en una sola lista.'}</p>
      </div>
      {compare ? <Compare/> : <><ProfileSearch/><Favorites/></>}
    </main>
  </>
}
