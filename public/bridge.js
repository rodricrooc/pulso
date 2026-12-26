// Solo FastAPI agrega este script al panel durante la migración a React.
const localHome = document.querySelector('.brand')
localHome.href = '/'
localHome.title = 'Volver a favoritos'
// ready distingue carga y lista vacía. saving bloquea cambios simultáneos.
let records = []
let ready = false
let saving = false

/**
 * Distribuye la respuesta de Python entre las dos redes usando el formato del panel anterior.
 * Actualiza listas, estrellas y búsqueda visible para que reflejen los favoritos del servidor.
 */
function reflectFavorites() {
  data.storyFavorites = records.filter(item => item.network === 'instagram').map(item => item.username)
  data.tiktok = records.filter(item => item.network === 'tiktok').map(item => item.username)
  if ($('#favorites')) $('#favorites').innerHTML = favoriteList()
  if (page === 'historias' && $('#storyResult')?.textContent && $('#storyForm input').value) {
    storySearch($('#storyForm'))
  }
  if ($('#ttList')) $('#ttList').innerHTML = ttFavorites()
  document.querySelectorAll('.favorite').forEach(button => {
    button.outerHTML = favoriteButton(button.dataset.id)
  })
  if (page === 'tiktok' && ttCurrent) showTikTok(ttCurrent)
}

/**
 * Consulta los favoritos sin caché antes de permitir cambios.
 * Si Python no responde, deja ready en falso y conserva un mensaje explícito para el usuario.
 */
async function loadFavorites() {
  try {
    const response = await fetch('/api/favorites', { cache: 'no-store' })
    if (!response.ok) throw Error()
    records = await response.json()
    ready = true
    reflectFavorites()
  } catch {
    ready = false
    notify('No se pudo conectar con los favoritos locales.')
  }
}

// Captura el evento antes del prototipo para que las estrellas usen solo la API local.
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-act="favorite"], [data-tt="toggle"], [data-tt="remove"]')
  if (!button) return
  event.stopImmediatePropagation()
  if (saving) return
  if (!ready) return notify('Espera a que carguen los favoritos o recarga el panel.')
  const network = button.dataset.tt ? 'tiktok' : 'instagram'
  const username = button.dataset.name || button.dataset.id || ttCurrent
  const old = records.find(item => item.network === network && item.username === username)
  saving = true
  try {
    const response = await fetch('/api/favorites' + (old ? '/' + old.id : ''), old
      ? { method: 'DELETE' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ network, username }) })
    if (!response.ok) throw Error()
    notify(old ? 'Favorito eliminado' : 'Guardado en este equipo')
  } catch {
    notify('No se pudo completar el cambio. Revisa la lista.')
  } finally {
    await loadFavorites()
    saving = false
  }
}, true)

// Refresca al restaurar la página y prepara el usuario enviado desde React.
window.addEventListener('pageshow', async () => {
  await loadFavorites()
  const requested = new URLSearchParams(location.search).get('user')
  if (!requested || !$('#storyForm')) return
  // Un enlace compartido conserva su red aunque se haya cambiado la pestaña.
  const red = requested.match(/^(?:https?:\/\/)?(?:(?:www|m)\.)?(instagram|tiktok)\.com\//i)?.[1]?.toLowerCase()
  const target = red === 'instagram' ? 'historias' : red
  if (target && target !== page) {
    window.history.replaceState(null, '', location.pathname + '#' + target)
    render()
  }
  $('#storyForm input').value = requested
  $('#storyForm').requestSubmit()
  window.history.replaceState(null, '', location.pathname + location.hash)
})
