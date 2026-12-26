'use strict';
// Solo se admiten archivos de seguidores y seguidos con nombres reconocibles.
const relationshipFile=/(?:^|\/)(followers|following)(?:_(\d+))?\.(json|html)$/i;
// Tope acumulado en bytes para limitar el trabajo y la memoria de las importaciones.
const limit=32*1024*1024;
/**
 * Convierte un usuario o enlace de perfil de Instagram en un nombre normalizado.
 * Rechaza valores que no coinciden con las reglas y devuelve una cadena vacía para señalarlos.
 */
function username(raw){
 const v=String(raw||'').trim().toLowerCase();
 const url=v.match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:_u\/|stories\/)?([a-z0-9._]{1,30})\/?(?:[?#].*)?$/);
 const name=url?url[1]:v.replace(/^@/,'');
 return /^(?!\.)(?!.*\.\.)[a-z0-9._]{1,30}(?<!\.)$/.test(name)?name:'';
}
/**
 * Lee nombres separados por espacios, comas o punto y coma. Rechaza una lista con entradas inválidas.
 * Set elimina duplicados para que una cuenta aparezca una sola vez.
 */
function pasted(raw){
 if(!raw.trim())return null;
 const names=raw.trim().split(/[\s,;]+/).map(username);
 if(names.includes(''))throw Error('Pega solo nombres de usuario o enlaces a perfiles, sin nombres completos ni fechas.');
 return [...new Set(names)];
}
/**
 * Extrae nombres de los formatos JSON o HTML exportados por Instagram.
 * El HTML se analiza como texto y nunca se inserta como marcado ejecutable en la página.
 */
function fromExport(file,raw){
 if(/\.html$/i.test(file)){
  const links=raw.matchAll(/<a\b[^>]*?\bhref\s*=\s*["'](https?:\/\/(?:www\.)?instagram\.com\/[^"']+)["']/gi);
  const names=Array.from(links,m=>username(m[1])).filter(Boolean);
  if(!names.length)throw Error('El HTML no contiene perfiles reconocibles. Prueba con JSON.');
  return names;
 }
 const body=JSON.parse(raw.replace(/^\uFEFF/,''));
 const list=Array.isArray(body)?body:body.relationships_followers??body.relationships_following;
 if(!Array.isArray(list))throw Error('Falta la lista de cuentas en el JSON.');
 return list.map(item=>{
  const row=item.string_list_data?.[0];
  const name=username(row?.value)||username(row?.href)||username(item.title);
  if(!name)throw Error('Hay perfiles ilegibles en el JSON. Comprueba la exportación.');
  return name;
 });
}
// Descomprime solo archivos coincidentes en memoria sin ejecutar HTML ni escribirlos a disco.
/**
 * Lee el índice de un ZIP en memoria y selecciona únicamente archivos de relaciones.
 * Comprueba tamaños, métodos de compresión y partes. No descomprime archivos a disco ni ejecuta su contenido.
 */
async function zipParts(file){
 const view=async(start,length)=>new DataView(await file.slice(start,start+length).arrayBuffer());
 const end=await view(Math.max(0,file.size-65557),65557);
 let i=end.byteLength-22;
 while(i>=0&&end.getUint32(i,true)!==0x06054b50)i--;
 if(i<0)throw Error('ZIP incompleto. Vuelve a descargarlo.');
 const offset=end.getUint32(i+16,true),length=end.getUint32(i+12,true);
 if(length>limit||offset+length>file.size)throw Error('ZIP demasiado grande. Selecciona solo los archivos de seguidores y seguidos.');
 const index=await view(offset,length),parts=[];
 for(let n=0;n<length;){
  if(index.getUint32(n,true)!==0x02014b50)throw Error('Formato de ZIP no compatible.');
  const len=index.getUint16(n+28,true),name=new TextDecoder().decode(new Uint8Array(index.buffer,n+46,len));
  if(relationshipFile.test(name)&&!name.includes('__MACOSX/')){
   const address=index.getUint32(n+42,true),method=index.getUint16(n+10,true);
   const packed=index.getUint32(n+20,true),size=index.getUint32(n+24,true);
   if(![0,8].includes(method)||index.getUint16(n+8,true)&1)throw Error('Descomprime el ZIP y selecciona los JSON o HTML.');
   if(size>limit||packed>limit||address+packed>offset)throw Error('Archivo de relaciones dañado o demasiado grande.');
   parts.push({name,size,read:async()=>{
    const header=await view(address,30);
    if(header.getUint32(0,true)!==0x04034b50)throw Error('Archivo ZIP dañado.');
    const start=address+30+header.getUint16(26,true)+header.getUint16(28,true);
    let stream=file.slice(start,start+packed).stream();
    if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
    const reader=stream.getReader(),bytes=new Uint8Array(size);
    let pos=0;
    while(true){
     const {value,done}=await reader.read();
     if(done)break;
     if(pos+value.length>size){await reader.cancel();throw Error('Tamaño de archivo inválido.')}
     bytes.set(value,pos);pos+=value.length;
    }
    if(pos!==size)throw Error('Archivo ZIP incompleto.');
    return new TextDecoder().decode(bytes);
   }});
  }
  n+=46+len+index.getUint16(n+30,true)+index.getUint16(n+32,true);
 }
 return parts;
}
/**
 * Combina los archivos de una exportación en seguidores y seguidos.
 * Ordena las partes numeradas, detecta duplicados o partes ausentes y limita el tamaño total.
 */
async function readLists(files){
 const parts=[];
 for(const file of files){
  if(/\.zip$/i.test(file.name))parts.push(...await zipParts(file));
  else if(relationshipFile.test(file.name))parts.push({name:file.name,size:file.size,read:()=>file.text()});
 }
 if(parts.length>200||parts.reduce((s,p)=>s+p.size,0)>limit)throw Error('Las listas superan los 32 MB.');
 const groups={followers:[],following:[]},out={};
 for(const part of parts){
  const [,key,n]=part.name.match(relationshipFile);
  groups[key.toLowerCase()].push({...part,part:Number(n||1)});
 }
 for(const [key,group] of Object.entries(groups)){
  if(!group.length)continue;
  const all=new Set();
  for(const [j,p] of group.sort((a,b)=>a.part-b.part).entries()){
   if(p.part!==j+1)throw Error('Hay archivos duplicados o faltan partes. Selecciona todas las partes de una sola exportación.');
   for(const handle of fromExport(p.name,await p.read()))all.add(handle);
  }
  out[key]=[...all];
 }
 if(!out.followers)throw Error('Selecciona el ZIP original o todos los archivos followers_1, followers_2, etc.');
 return out;
}
/**
 * Calcula diferencias entre listas en memoria. Sin una lista previa no puede identificar bajas o altas.
 * Las cuentas seguidas permiten calcular reciprocidad y la intersección de mutuos.
 */
function diffLists(previous,current){
 const before=new Set(previous?.followers),now=new Set(current?.followers);
 return {
  lost:previous?previous.followers.filter(h=>!now.has(h)):null,
  oneWay:current?.following?.filter(h=>!now.has(h))??null,
  new:previous?current.followers.filter(h=>!before.has(h)):null,
  both:current?.following?.filter(h=>now.has(h))??null,
  all:current?.followers??null
 };
}
/**
 * Abre el flujo de importación manual y valida los archivos antes de sustituir los datos guardados.
 * Solicita dos momentos para comparar y conserva solo la información necesaria.
 */
function showImport(){
 const last=data.connections?.current;
 dialog(last?'Actualizar listas':'Importar mis listas',`<form id="importer">
 <p>Usa listas completas de una sola cuenta. Pulso procesa los nombres en este navegador y ${remember?'guarda aquí las dos últimas listas.':'los conserva hasta recargar.'}</p>
 <div class="pills"><button type="button" id="pasteMode" aria-pressed="true">Pegar nombres</button><button type="button" id="fileMode" aria-pressed="false">ZIP, JSON o HTML</button></div>
 <div id="textFields"><label>Seguidores actuales<textarea name="followers" rows="3" placeholder="@usuario1, @usuario2, …" spellcheck="false"></textarea></label>
 <label>Seguidos · opcional<textarea name="following" rows="2" placeholder="Cuentas que sigues" spellcheck="false"></textarea></label></div>
 <div id="fileFields" hidden><label>Exportación actual<input type="file" name="latest" accept=".zip,.json,.html" multiple></label>
 <small>Elige el ZIP completo o todos los archivos followers y following de la misma exportación.</small>
 <details><summary>Cómo obtener mi ZIP</summary><p>En el Centro de cuentas, crea una exportación al dispositivo. Elige «Seguidores y seguidos», todo el período y formato JSON o HTML.</p><a href="https://accountscenter.instagram.com/info_and_permissions/" target="_blank" rel="noopener noreferrer">Ir al Centro de cuentas ↗</a></details></div>
 <label>Fecha de la lista actual<input type="date" name="date" value="${day()}" max="${day()}" required></label>
 ${last?`<p>Se comparará con tu lista del ${fmt(last.date)} de ${num(last.followers.length)} seguidores. Comprueba que sea la misma cuenta.</p>`:
 `<details id="earlier"><summary>Añadir lista anterior para detectar bajas</summary>
 <label id="beforeText">Seguidores anteriores<textarea name="before" rows="3" placeholder="@usuario1, @usuario2, …"></textarea></label>
 <label id="beforeFiles" hidden>Exportación anterior<input type="file" name="older" accept=".zip,.json,.html" multiple></label>
 <label>Fecha anterior<input type="date" name="oldDate" max="${day()}" value="${day(-1)}"></label></details>
 <small>Con una lista puedes empezar hoy. Para ver quién falta se necesitan dos momentos distintos.</small>`}
 <div id="review" role="status"></div><button class="btn primary wide" type="submit">Revisar listas ${icon('arrow',17)}</button></form>`);
 const form=$('#importer'),f=form.elements,review=$('#review'),submit=form.querySelector('[type=submit]');
 let fileMode=false,prepared=null,revision=0;
 function clear(){
  revision++;prepared=null;review.textContent='';submit.disabled=false;submit.textContent='Revisar listas';
 }
 function changeMode(value){
  fileMode=value;clear();
  $('#pasteMode').setAttribute('aria-pressed',!value);$('#fileMode').setAttribute('aria-pressed',value);
  $('#textFields').hidden=value;$('#fileFields').hidden=!value;
  if(!last){$('#beforeText').hidden=value;$('#beforeFiles').hidden=!value}
 }
 $('#pasteMode').onclick=()=>changeMode(false);
 $('#fileMode').onclick=()=>changeMode(true);
 form.oninput=clear;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(prepared){
   stopSync();data.connections=prepared;mode='mine';relation=prepared.previous?'lost':prepared.current.following?'oneWay':'all';
   location.hash='conexiones';finish();return;
  }
  const token=revision;
  submit.disabled=true;review.textContent='Leyendo listas…';
  try{
   if(fileMode&&[f.latest,f.older].some(field=>field&&Array.from(field.files).filter(file=>/\.zip$/i.test(file.name)).length>1))throw Error('Usa un solo ZIP por fecha.');
   const current=fileMode?await readLists(f.latest.files):{followers:pasted(f.followers.value),following:pasted(f.following.value)};
   if(!current.followers)throw Error('Añade tus seguidores actuales.');
   current.date=f.date.value;
   let previous=last;
   if(!last&&(fileMode?f.older.files.length:f.before.value.trim())){
    const before=fileMode?await readLists(f.older.files):{followers:pasted(f.before.value)};
    previous={date:f.oldDate.value,followers:before.followers};
   }
   if(previous&&(!previous.date||previous.date>current.date))throw Error('Revisa las fechas. La lista actual debe ser la más reciente.');
   if(token!==revision)return;
   const diff=diffLists(previous,current);
   if(last&&!diff.lost.length&&!diff.new.length&&last.date===current.date){
    previous=data.connections.previous;
    if(!current.following)current.following=last.following;
   }
   prepared={current,previous:previous?{followers:previous.followers,date:previous.date}:null};
   const changes=diffLists(prepared.previous,current);
   review.innerHTML=`<strong>${num(current.followers.length)} ${current.followers.length===1?'seguidor':'seguidores'} · ${current.following?num(current.following.length)+(current.following.length===1?' seguido':' seguidos'):'sin lista de seguidos'}</strong><br>${changes.lost?`${num(changes.lost.length)} ${changes.lost.length===1?'posible baja':'posibles bajas'} · ${num(changes.new.length)} ${changes.new.length===1?'nuevo':'nuevos'}`:'Primera lista de referencia'}<br>Comprueba los totales antes de guardar. ${data.autoLists?'La importación manual desvinculará la carpeta.':''} ${last?'Se actualizará la comparación anterior.':''}`;
   submit.textContent='Guardar y ver resultados';
  }catch(error){
   if(token!==revision)return;
   review.textContent=error.constructor===Error?error.message:'No se pudo leer la exportación. Prueba con los JSON o pega los nombres.';
  }finally{
   if(token===revision){submit.disabled=false;submit.scrollIntoView({block:'nearest'})}
  }
 };
}
// Relaciones ficticias disponibles en la demo. No se consultan cuentas reales.
const demoConnections={
 "previous": {
  "followers": [
   "martina.foco",
   "nico.ruta",
   "valentina.costa",
   "cami.andes",
   "tomas.norte",
   "luz.archive",
   "viajes.con.sol",
   "elena.photo",
   "daniel.mov",
   "sofi.study",
   "lau.sur",
   "fran.lagos",
   "viajame.cl",
   "andrea.tomo",
   "mila.arts"
  ]
 },
 "current": {
  "followers": [
   "luz.archive",
   "viajes.con.sol",
   "elena.photo",
   "daniel.mov",
   "sofi.study",
   "lau.sur",
   "fran.lagos",
   "viajame.cl",
   "andrea.tomo",
   "mila.arts",
   "lucia.montes",
   "laura.nube",
   "tom.letras",
   "david.surf"
  ],
  "following": [
   "cami.andes",
   "nico.ruta",
   "mar.viajera",
   "museo.foto",
   "la.ruta.7",
   "solazul",
   "playa.films",
   "luz.archive",
   "viajes.con.sol",
   "elena.photo",
   "daniel.mov",
   "sofi.study",
   "lau.sur",
   "tom.letras"
  ]
 }
};
const categories={"lost":"Dejaron de seguirte","oneWay":"No te siguen de vuelta","new":"Nuevos","both":"Mutuos","all":"Seguidores"};
let relation='lost',results={},batch=50;
/**
 * Construye la pantalla de relaciones con filtros, importación y acceso a comparación por carpeta.
 */
function connections(){
 const demoMode=mode==='demo',lists=demoMode?demoConnections:data.connections;
 results=diffLists(lists?.previous,lists?.current);
 const stamp=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
 return `<section class="panel connections">
 <div class="heading"><div><h2>${demoMode?'Ejemplo de comparación':lists?'Última comparación':'Empieza con tu lista de seguidores'}</h2>
 <p>${demoMode?'Muestra ficticia de dos listas. Importa las tuyas para ver perfiles reales.':lists?`${lists.previous?stamp(lists.previous.date)+' → ':''}${stamp(lists.current.date)} · ${num(lists.current.followers.length)} ${lists.current.followers.length===1?'seguidor':'seguidores'}`:'Pega tus listas o elige el ZIP de Instagram. Los nombres se procesan en este navegador.'}</p></div>
 <button class="btn primary" data-act="import">${icon('add')}${data.connections?'Actualizar listas':'Importar listas'}</button></div>
 ${syncPanel()}
 <div class="categories">${Object.entries(categories).map(([key,label],i)=>`<button data-act="relation" data-id="${key}" aria-pressed="${key===relation}">${icon(['loss','oneway','gain','both','people'][i])}<span>${label}</span><b>${num(results[key]?.length)}</b></button>`).join('')}</div>
 <div class="heading"><h2>${categories[relation]}</h2><label class="find">${icon('search',17)}<input type="search" id="lookup" placeholder="Buscar usuario" aria-label="Buscar usuario"></label></div>
 <p class="hint">${({lost:'Nombres que ya no aparecen en la segunda lista. Un cambio de usuario, una desactivación o una lista incompleta también pueden causar una baja.',oneWay:'Sigues a estas cuentas y no figuran entre tus seguidores. Abre su perfil y elige Siguiendo → Dejar de seguir en Instagram.',new:'Nombres presentes solo en la lista más reciente.',both:'Se siguen mutuamente según las listas actuales.',all:'Cuentas de tu lista de seguidores más reciente.'})[relation]}</p>
 <div id="matches" aria-live="polite"></div>
 ${!demoMode&&lists?'<button class="forget" data-act="forget">Borrar listas de este dispositivo</button>':''}</section>`;
}
/**
 * Aplica la búsqueda y categoría elegidas y vuelve a mostrar el bloque de resultados.
 */
function matches(){
 const list=results[relation],target=$('#matches');
 if(!list){
  target.innerHTML=`<div class="emptyList">${icon('people',32)}<h3>${!data.connections?'Aún no hay listas':relation==='lost'||relation==='new'?'Falta otra lista de seguidores':'Falta la lista de seguidos'}</h3><p>${relation==='lost'||relation==='new'?'Compara dos listas completas de la misma cuenta en fechas distintas.':'Añade seguidores y seguidos de la misma fecha para compararlos.'}</p><button class="btn" data-act="import">Importar listas</button></div>`;
  return;
 }
 const q=$('#lookup').value.toLowerCase().trim().replace(/^@/,'');
 const users=list.filter(h=>h.includes(q));
 target.innerHTML=users.slice(0,batch).map((h,i)=>`<div class="person">
 <span class="portrait">${mode==='demo'?`<img src="${1+i%12}.jpg" alt="">`:esc(h.slice(0,2).toUpperCase())}</span><b>@${esc(h)}</b>
 ${mode==='demo'?'<small>Ejemplo</small>':`${favoriteButton(h)}<a class="btn" target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/${encodeURIComponent(h)}/">Ver perfil ${icon('up',15)}</a>`}</div>`).join('')||blank(q?'Ningún usuario coincide con la búsqueda.':'No hay cuentas en este grupo.');
 if(users.length>batch)target.innerHTML+=`<button class="btn wide" data-act="more">Mostrar más · ${num(users.length-batch)} restantes</button>`;
}
/**
 * Presenta las cuentas de la categoría elegida en lotes para evitar crear demasiados elementos a la vez.
 */
function listCards(){
 const {previous,current}=data.connections,diff=diffLists(previous,current);
 const date=fmt(current.date,{day:'numeric',month:'short',year:'numeric'});
 const values=[['all','people','Seguidores'],['new','gain','Nuevos seguidores'],['lost','loss','Posibles bajas'],['oneWay','oneway','No te siguen de vuelta']];
 return `<div class="cards">${values.map(([key,ic,title],i)=>{
 const note=i===0?date:i===3?(current.following?date:'Faltan seguidos'):previous?`${fmt(previous.date)} → ${fmt(current.date)}`:'Falta una lista anterior';
 return `<button class="panel kpi" data-act="viewList" data-id="${key}"><span class="label">${title}</span><strong>${num(diff[key]?.length)}</strong><span class="compare listDate">${note}</span></button>`;
 }).join('')}</div>`;
}
/**
 * Presenta los controles disponibles para aportar o consultar listas desde el modo actual.
 */
function accessRow(){
 const recent=mode==='mine'?data.connections:null;
 const count=recent?.previous?diffLists(recent.previous,recent.current).lost.length:null;
 return `<div class="shortcuts">
 <a class="shortcut" data-act="lost" href="#conexiones"><i>${icon('loss',19)}</i><span>Dejaron de seguirte${count==null?'':`<small>${num(count)}</small>`}</span>${icon('up',16)}</a>
 <a class="shortcut" data-act="oneWay" href="#conexiones"><i>${icon('oneway',19)}</i><span>No te siguen de vuelta</span>${icon('up',16)}</a>
 <a class="shortcut" href="#historias"><i>${icon('hidden',19)}</i><span>Historias públicas</span>${icon('up',16)}</a>
 </div>`;
}
/**
 * Devuelve favoritos de Instagram del estado del panel. En Python el adaptador alimenta ese estado.
 */
function savedStories(){
 return mode==='off'?[]:data.storyFavorites||[];
}
/**
 * Construye una estrella accesible con el usuario en data-id y su estado en aria-pressed.
 */
function favoriteButton(h){
 if(mode==='off')return '';
 const saved=savedStories().includes(h),title=saved?`Quitar a @${h} de favoritos`:`Guardar a @${h} en favoritos de Historias`;
 return `<button class="bare favorite" data-act="favorite" data-id="${esc(h)}" title="${esc(title)}" aria-label="${esc(title)}" aria-pressed="${saved}">${icon('favorite',19)}</button>`;
}
/**
 * Agrupa estrella, avisos, visor y descarga para una cuenta pública sin consultar aún al proveedor.
 */
function storyRow(h){
 return `<div class="storyRow">${favoriteButton(h)}<strong>@${esc(h)}</strong>
 <div><button type="button" class="btn" data-act="storyAlerts" data-id="${esc(h)}" aria-label="Configurar avisos de @${esc(h)}">${icon('bell',16)}Avisos</button>
 <button class="btn" data-view="ig" data-name="${esc(h)}">Ver contenido</button><button class="btn downloadStory" data-act="saveStory" data-id="${esc(h)}" aria-label="Descargar contenido de @${esc(h)}" title="Descargar archivo">${icon('save',17)}<span>Descargar</span></button></div></div>`;
}
/**
 * Construye la lista de favoritos y el mensaje sobre dónde se guardan.
 */
function favoriteList(){
 if(mode==='off')return '<button class="btn" data-act="manage">Elegir cuenta para guardar favoritos</button>';
 const list=savedStories();
 return `<div class="heading"><h2>Favoritos <small>${num(list.length)}</small></h2></div>
 ${list.length?list.map(storyRow).join(''):`<p class="emptyStars">${icon('favorite',18)} Busca una cuenta y toca la estrella para guardarla aquí.</p>`}
 <small>${localServer?'Favoritos guardados en este equipo.':remember?'Favoritos guardados en este navegador.':'Se perderán al recargar.'} Instagram envía los avisos de las cuentas que sigues. Actívalos desde «Avisos» en cada perfil.</small>`;
}
/**
 * Alterna favoritos en la versión estática y sincroniza estrellas y listas visibles.
 * En Python bridge.js captura el clic antes y aplica la operación mediante la API.
 */
function toggleFavorite(h,button){
 if(mode==='off'||!h||username(h)!==h)return;
 const list=savedStories(),remove=list.includes(h);
 data.storyFavorites=remove?list.filter(user=>user!==h):[h,...list];
 const origin=button.closest('#storyResult, #favorites, #matches');
 if($('#favorites'))$('#favorites').innerHTML=favoriteList();
 if(origin?.id==='storyResult'&&!remove){
  $('#storyForm').reset();origin.replaceChildren();
 }
 document.querySelectorAll('.favorite').forEach(el=>{
  if(el.dataset.id===h)el.outerHTML=favoriteButton(h);
 });
 const scope=origin?.id==='storyResult'?$('#favorites'):origin;
 const next=Array.from(scope?.querySelectorAll('.favorite')||[]).find(el=>el.dataset.id===h);
 (next||$('#storyForm input'))?.focus({preventScroll:true});
 notify(remove?'Favorito eliminado. Los avisos de Instagram no cambian.':'Guardado en Historias · Favoritos');
 persist();
}
/**
 * Explica cómo activar los avisos en la aplicación Instagram. Pulso no vigila historias en segundo plano.
 */
function storyAlerts(h){
 if(!h||username(h)!==h)return;
 dialog('Avisos de historias',`<p>Configura las notificaciones de <strong>@${esc(h)}</strong> en la app de Instagram.</p>
 <ol class="noticeSteps"><li>Abre el perfil. Para recibir avisos debes seguir la cuenta.</li><li>Toca la campana ${icon('bell',16)} del perfil y activa <strong>Historias</strong>.</li><li>Permite las notificaciones de Instagram en tu teléfono.</li></ol>
 <a class="btn primary wide" target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/${encodeURIComponent(h)}/">Abrir perfil en Instagram ${icon('up',16)}</a>
 <p class="noticeNote">Instagram envía los avisos. Pulso no puede comprobar si están activos. Abrir la historia en Instagram puede registrar tu visualización.</p>
 <a class="privacy-link" target="_blank" rel="noopener noreferrer" href="https://help.instagram.com/1687419104847502/">Ayuda de Instagram ↗</a>`);
}
/**
 * Construye el buscador de Instagram y explica las condiciones del visor externo integrado.
 */
function stories(){
 return `<section class="storyHero">
 <div><div class="tag">${icon('hidden',18)} Sin iniciar sesión en Instagram</div>
 <h2>Instagram público</h2>
 <p>Busca un usuario o pega el enlace de su perfil para ver historias, destacadas, publicaciones y reels.</p>
 <form id="storyForm" autocomplete="off"><div>${icon('search',20)}<input name="user" aria-label="Usuario público de Instagram" placeholder="@usuario" required maxlength="250" autocapitalize="none" spellcheck="false"><button class="btn primary">Buscar ${icon('arrow',17)}</button></div><span role="alert" id="storyError"></span></form>
 <div id="storyResult" aria-live="polite"></div>
 <small>Al abrir el visor, PvGram recibe tu IP y el usuario consultado. No necesitas tu cuenta de Instagram. El anonimato no está garantizado. No ingreses contraseñas.</small></div>
 </section>
 <section id="favorites" aria-label="Favoritos de historias">${favoriteList()}</section>
 <div class="helpGrid">
 <section class="panel"><h2>${icon('insta',22)} Instagram Plus</h2><p>Si tienes la suscripción y aparece la opción, mantén pulsada una historia en la barra de Instagram y elige la vista previa. Abrirla normalmente puede registrar tu cuenta.</p><a target="_blank" rel="noreferrer noopener" href="https://about.fb.com/ltam/news/2026/06/presentamos-instagram-plus/">Ver la guía de Meta ↗</a></section>
 <section class="panel"><h2>${icon('shield',22)} Límites de privacidad</h2><p>El visor solo sirve para cuentas públicas. Las historias de cuentas privadas o de Mejores amigos quedan fuera. Usar otra cuenta de Instagram puede mostrar esa cuenta en la lista de espectadores.</p></section></div>`;
}
/**
 * Abre la herramienta de vista previa y descarga de un archivo directo autorizado.
 * Comprueba HTTPS y una lista de dominios. Omite credenciales, controla MIME y limita el archivo a 100 MB.
 * Las restricciones CORS y los enlaces vencidos pueden impedir la descarga.
 */
function saveStory(h){
 if(!h||h!==(page==='tiktok'?ttName(h):username(h)))return;
 dialog('Ver y descargar',`<p>Para guardar una publicación, historia o destacada, usa «Download» en el visor si está disponible.</p>
 <button class="btn primary wide" data-view="${page==='tiktok'?'tt':'ig'}" data-name="${esc(h)}">Ver contenido de @${esc(h)}</button>
 <details class="directFile" open><summary>Enlace directo al archivo</summary>
 <form id="mediaForm" autocomplete="off"><label>Enlace de la foto o el video<input type="url" name="media" placeholder="https://…cdninstagram.com/…" required spellcheck="false"></label>
 <small>Admite archivos de Instagram, Facebook, TikTok y StoryNavigation si el servidor permite su descarga. El enlace del perfil no es un archivo.</small>
 <button class="btn wide">${icon('save',16)}Cargar vista previa</button><p role="status" id="mediaNote"></p><div id="mediaPreview"></div></form></details>
 <small>Guarda solo contenido propio o que tengas permiso para descargar. El visor recibe el usuario consultado y tu IP. No introduzcas tu contraseña.</small>`);
 const form=$('#mediaForm'),note=$('#mediaNote');
 form.onsubmit=async e=>{
  e.preventDefault();
  const preview=$('#mediaPreview');
  preview.replaceChildren();
  let target;try{target=new URL(form.elements.media.value)}catch{note.textContent='Revisa el enlace.';return}
  if(target.protocol!=='https:'||target.username||target.password||target.port||!/(^|\.)(cdninstagram\.com|fbcdn\.net|tiktokcdn\.com|tiktokcdn-us\.com|tiktokv\.com|storynavigation\.com)$/i.test(target.hostname)){
   note.textContent='Usa el enlace HTTPS de un archivo de alguno de los servidores indicados.';return;
  }
  const button=form.querySelector('button'),controller=new AbortController();
  const cancel=()=>controller.abort();
  modal.addEventListener('close',cancel,{once:true});
  button.disabled=true;note.textContent='Preparando archivo…';
  try{
   const res=await fetch(target,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
   const ext=({'image/jpeg':'jpg','image/webp':'webp','image/png':'png','video/mp4':'mp4','video/webm':'webm'})[res.headers.get('content-type')?.split(';')[0]];
   if(!res.ok||!ext||!res.body)throw Error();
   const reader=res.body.getReader(),chunks=[];
   let size=0;
   while(true){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.length;
    if(size>100*1024*1024){await reader.cancel();note.textContent='El archivo supera los 100 MB.';return}
    chunks.push(value);
   }
   if(!size||!form.isConnected||!modal.open)return;
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob(chunks,{type:res.headers.get('content-type')}));
   a.download=`pulso-${h}-${Date.now()}.${ext}`;a.className='btn primary wide';a.textContent='Descargar '+ext.toUpperCase();
   const video=['mp4','webm'].includes(ext),media=document.createElement(video?'video':'img');
   if(video){media.controls=true;media.playsInline=true}else media.alt='Vista previa del archivo';
   const release=()=>{media.removeAttribute('src');URL.revokeObjectURL(a.href);form.removeEventListener('submit',release);modal.removeEventListener('close',release)};
   modal.addEventListener('close',release,{once:true});form.addEventListener('submit',release,{once:true});
   media.src=a.href;preview.replaceChildren(media,a);
   note.textContent='Archivo preparado.';form.reset();
  }catch{note.textContent='El enlace venció o el servidor no permite la descarga directa. Prueba el control de descarga del visor.'}
  finally{button.disabled=false;modal.removeEventListener('close',cancel)}
 };
}
/**
 * Normaliza una búsqueda y muestra controles para esa cuenta o enfoca su favorito existente.
 * No inicia sesión ni solicita contenido al proveedor automáticamente.
 */
function storySearch(form){
 const out=$('#storyResult'),error=$('#storyError'),h=username(form.elements.user.value.trim().replace(/^(https?:\/\/(?:www\.|m\.)?instagram\.com\/stories\/[a-z0-9._]+)\/\d+\/?(?:[?#].*)?$/i,'$1'));
 out.innerHTML='';error.textContent='';
 if(!h||['stories','p','reel','explore','accounts','direct','reels'].includes(h)){
  error.textContent='Escribe un usuario válido o pega un enlace de perfil de Instagram.';return;
 }
 if(savedStories().includes(h)){
  out.textContent='Ya está en favoritos.';
  const favorite=Array.from($('#favorites').querySelectorAll('.favorite')).find(el=>el.dataset.id===h);
  favorite?.closest('.storyRow').querySelector('[data-act="storyAlerts"]').focus();
  return;
 }
 out.innerHTML=storyRow(h);
}
document.addEventListener('input',e=>{
 if(e.target.id==='lookup'){batch=50;matches()}
 if(e.target.form?.id==='storyForm'){if(page==='tiktok')ttCurrent='';$('#storyResult').textContent='';$('#storyError').textContent=''}
});
// Un único listener atiende el formulario de Historias y lo dirige a la red activa.
document.addEventListener('submit',e=>{
 if(e.target.id==='storyForm'){e.preventDefault();if(page==='tiktok')showTikTok(e.target.elements.user.value);else storySearch(e.target)}
});
