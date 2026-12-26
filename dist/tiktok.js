'use strict';
let ttCurrent='';
/**
 * Normaliza un nombre o un enlace completo de TikTok y rechaza valores fuera de formato.
 */
function ttName(raw){
 let value=raw.trim();
 if(/^(?:https?:\/\/)?(?:(?:www|m)\.)?tiktok\.com\//i.test(value)){
  const url=new URL(/^https?:/i.test(value)?value:'https://'+value);
  value=url.pathname.match(/^\/@([\w.]+)(?:\/.*)?$/)?.[1]||'';
 }
 return /^@?[\w.]{1,24}$/.test(value)&&!value.endsWith('.')?value.replace(/^@/,'').toLowerCase():'';
}
/**
 * Recupera favoritos de TikTok y filtra nombres inválidos antes de usarlos en plantillas.
 */
function ttSaved(){
 return (data.tiktok||[]).filter(h=>typeof h==='string'&&h&&ttName(h)===h);
}
/**
 * Genera la lista de TikTok con controles para abrir o quitar cada favorito.
 */
function ttFavorites(){
 const list=ttSaved();
 return `<h2>Favoritos de TikTok</h2>${list.length?list.map(h=>`<div class="ttRow"><button data-tt="open" data-name="${h}">@${h}</button><button class="btn" data-tt="remove" data-name="${h}" aria-label="Quitar @${h} de favoritos">Quitar</button></div>`).join(''):'<p>Guarda perfiles para volver a consultarlos con un toque.</p>'}`;
}
/**
 * Construye las pestañas de redes y muestra el buscador correspondiente a la ruta actual.
 */
function storyNetworks(){
 const tik=page==='tiktok';
 return `<div class="networks"><a href="#historias" ${!tik?'aria-current="page"':''}>${icon('insta',17)} Instagram</a><a href="#tiktok" ${tik?'aria-current="page"':''}><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 2h3a5 5 0 0 0 5 5v4a9 9 0 0 1-5-1.5V16a7 7 0 1 1-8-6.9v4.1A3 3 0 1 0 13 16V2z"/></svg>TikTok</a></div>`+(tik?`<section class="storyHero"><div>
 <h2>Historias y perfiles de TikTok</h2>
 <p>Busca una cuenta para consultar sus historias, seguidores, seguidos, me gusta y videos recientes.</p>
 <form id="storyForm" autocomplete="off"><div>${icon('search',20)}<input name="user" value="${ttCurrent?'@'+ttCurrent:''}" aria-label="Usuario de TikTok" placeholder="@usuario o enlace de perfil" maxlength="500" required autocapitalize="none" spellcheck="false"><button class="btn primary">Buscar ${icon('arrow',17)}</button></div><span role="alert" id="storyError"></span></form>
 <div id="storyResult" aria-live="polite">${ttCurrent?ttResult(ttCurrent):''}</div>
 <small>La búsqueda se prepara en tu navegador. Al abrir un servicio o cargar la ficha, ese sitio recibe tu IP y puede registrar la consulta. Nunca introduzcas tu contraseña en el visor externo.</small>
 </div></section><section class="panel ttList" id="ttList">${ttFavorites()}</section>`:stories());
}
/**
 * Muestra los controles para una cuenta de TikTok. Abrir el visor es una acción separada de buscar.
 */
function ttResult(h){
 const saved=ttSaved().includes(h);
 return `<div class="ttRow"><strong>@${h}</strong><button class="btn" data-tt="toggle" aria-pressed="${saved}">${icon('favorite',16)} ${saved?'Guardado':'Guardar'}</button></div>
 <div class="ttActions"><button class="btn primary" data-view="tt" data-name="${h}">Ver contenido</button><button class="btn" data-tt="stats">Ver estadísticas</button><button class="btn" data-act="saveStory" data-id="${h}">Descargar</button></div>
 <small>Historias, destacadas y publicaciones públicas según disponibilidad. Los visores reciben tu IP y el usuario consultado. El anonimato no está garantizado.</small>
 <div id="ttStats"></div>`;
}
/**
 * Valida el usuario, actualiza el resultado y presenta un error si el formato no es válido.
 */
function showTikTok(raw){
 ttCurrent=ttName(raw);
 $('#storyError').textContent=ttCurrent?'':'Escribe el @usuario o pega un enlace completo como tiktok.com/@usuario.';
 $('#storyResult').innerHTML=ttCurrent?ttResult(ttCurrent):'';
 if(ttCurrent)$('#storyForm input').value='@'+ttCurrent;
}
/**
 * Carga la ficha oficial de TikTok dentro de un iframe aislado y sin sesión compartida.
 * La página del proveedor recibe datos de conexión y puede no admitir ciertos perfiles.
 */
function ttStats(h,box=$('#ttStats')){
 if(box.firstChild){box.replaceChildren();return false}
 box.innerHTML='<small>Ficha oficial de TikTok · Seguidores, seguidos, me gusta y videos. Si la ficha no aparece, prueba «Ver contenido». Las cuentas privadas o de menores no admiten esta vista.</small>';
 if(!('credentialless' in HTMLIFrameElement.prototype)){box.textContent='Esta vista sin sesión requiere Chrome o Edge actualizado.';return true}
 // Keep third-party code isolated from Pulso and its saved lists.
 const frame=document.createElement('iframe');
 frame.title='Perfil público de @'+h;
 frame.setAttribute('sandbox','allow-scripts');
 frame.referrerPolicy='no-referrer';frame.setAttribute('credentialless','');
 frame.srcdoc=`<!doctype html><html><head><meta name="referrer" content="no-referrer"><style>body{margin:0;font:15px system-ui}a{color:#222}</style></head><body><blockquote class="tiktok-embed" cite="https://www.tiktok.com/@${h}" data-unique-id="${h}" data-embed-type="creator" style="margin:0 auto;max-width:720px"><section><a href="https://www.tiktok.com/@${h}" target="_blank" rel="noopener noreferrer">Ver @${h} en TikTok ↗</a></section></blockquote><script async src="https://www.tiktok.com/embed.js"></script></body></html>`;
 box.append(frame);return true;
}
// Delegación de acciones de favoritos y estadísticas según el atributo data-tt.
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-tt]');
 if(!b||page!=='tiktok')return;
 const action=b.dataset.tt,h=ttName(b.dataset.name||ttCurrent);
 if(!h)return;
 if(action==='open'){showTikTok(h);$('#storyForm input').focus();return}
 if(action==='stats'){b.textContent=ttStats(h)?'Ocultar estadísticas':'Ver estadísticas';return}
 if(action==='copy'){
  try{await navigator.clipboard.writeText('@'+h);notify('Usuario copiado')}
  catch{$('#storyForm input').select();notify('Copia el usuario seleccionado')}
  return;
 }
 if(action==='toggle'||action==='remove'){
  const saved=ttSaved();
  data.tiktok=saved.includes(h)?saved.filter(name=>name!==h):[h,...saved];
  persist();$('#ttList').innerHTML=ttFavorites();
  if(ttCurrent===h){const toggle=$('[data-tt="toggle"]'),on=data.tiktok.includes(h);toggle.setAttribute('aria-pressed',String(on));toggle.innerHTML=icon('favorite',16)+(on?' Guardado':' Guardar')}
 }
});

/**
 * Abre el diálogo integrado con servicios externos por categoría.
 * Exige soporte credentialless para aislar la sesión y restringe navegación y ventanas mediante sandbox.
 * El proveedor sigue recibiendo la IP. La disponibilidad y el anonimato no están garantizados.
 */
function openContent(network,h){
 const tik=network==='tt';
 if(!h||h!==(tik?ttName(h):username(h)))return;
 const sources=tik?[
  ['Historias','LitTik','https://littik.com/@'+h+'/stories'],
  ['Destacadas · Beta','TikLora','https://tiklora.com/result?q='+h],
  ['Publicaciones','TikTok',''],['Descargas','LitTik','https://littik.com/@'+h]
 ]:[['Perfil público','PvGram','https://pvgram.com/?u='+h],['Otro visor','InSnoop','https://insnoop.com/']];
 if(!('credentialless' in HTMLIFrameElement.prototype)){
  dialog('Visor sin sesión','<p>Este navegador no admite el aislamiento de sesiones del visor. Prueba con Chrome o Edge actualizado. Puedes usar un enlace directo al archivo sin iniciar sesión.</p><button class="btn" data-act="saveStory" data-id="'+h+'">Archivo directo</button>');
  return;
 }
 if(modal.open)modal.close();
 dialog('@'+esc(h),`<section id="insideViewer">
 <div class="pills">${sources.map(([title],i)=>`<button data-source="${i}">${title}</button>`).join('')}</div>
 <p id="viewerNote"></p><div id="frameSlot"></div>
 <small>Solo contenido público. El proveedor ve tu IP y puede pedir una verificación. No inicies sesión. Usa Download si aparece y tienes permiso. Si falla, prueba otra pestaña.</small>
 <button class="btn" data-act="saveStory" data-id="${h}">${icon('save',16)} Archivo directo</button></section>`);
 const slot=$('#frameSlot'),buttons=Array.from($('#insideViewer').querySelectorAll('[data-source]'));
 function show(i){
  const [title,service,url]=sources[i];
  buttons.forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  const hint=service==='PvGram'?'Stories · Highlights · Posts · Reels':service==='InSnoop'?'Escribe @'+h+' en el buscador.':service==='TikLora'?'Servicio inestable. Si aparece 502, las destacadas no están disponibles.':'Si solicita verificación, el contenido puede quedar bloqueado.';
  $('#viewerNote').textContent=service+' · '+hint;
  slot.replaceChildren();
  if(service==='TikTok'){
   $('#viewerNote').textContent='Publicaciones recientes o enlace completo a un video o foto de TikTok.';
   slot.innerHTML='<form id="ttPlayer"><input type="url" required aria-label="Enlace de TikTok" placeholder="https://www.tiktok.com/@…/video/…"><button class="btn">Ver</button></form><small id="ttError" role="alert"></small><div id="ttVideo"></div>';
   ttStats(h,$('#ttVideo'));
   $('#ttPlayer').onsubmit=e=>{
    e.preventDefault();
    const id=ttPostId(e.currentTarget.querySelector('input').value);
    $('#ttError').textContent=id?'':'Pega el enlace completo de una publicación de TikTok.';
    if(!id)return;
    const player=document.createElement('iframe');
    player.setAttribute('credentialless','');player.referrerPolicy='no-referrer';
    player.setAttribute('sandbox','allow-scripts allow-same-origin');
    player.title='Publicación de TikTok';player.src='https://www.tiktok.com/player/v1/'+id+'?autoplay=0';
    $('#ttVideo').replaceChildren(player);
   };
   return;
  }
  const frame=document.createElement('iframe');
  frame.title=title+' de @'+h+' en '+service;
  frame.setAttribute('credentialless','');
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-downloads');
  frame.referrerPolicy='no-referrer';
  frame.src=url;slot.replaceChildren(frame);
 }
 buttons.forEach((el,i)=>el.onclick=()=>show(i));
 modal.addEventListener('close',function cleanup(){
  if(modal.open&&slot.isConnected)return;
  slot.replaceChildren();modal.removeEventListener('close',cleanup);
 });
 show(0);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-view]');if(b)openContent(b.dataset.view,b.dataset.name);
});

/**
 * Extrae el identificador de una URL completa de video o foto de TikTok para su reproductor oficial.
 */
function ttPostId(value){
 return value.trim().match(/^https:\/\/(?:(?:www|m)\.)?tiktok\.com\/@[\w.]{1,24}\/(?:photo|video)\/(\d{10,22})\/?(?:[?#].*)?$/i)?.[1]||'';
}
