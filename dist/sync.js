'use strict';
// Solo revisa exportaciones fechadas de la cuenta que se seleccionó expresamente.
// epoch invalida lecturas antiguas. busy impide dos comprobaciones de carpeta a la vez.
const folderSync={handle:null,epoch:0,busy:false,message:''};
/**
 * Muestra el estado de la carpeta vinculada y el acceso a su configuración.
 */
function syncPanel(){
 const current=data.autoLists;
 return '<section class="syncBox"><div><h3>Comparación automática</h3><p id="syncStatus" role="status">'+
 (current?esc(folderSync.message||'Carpeta vinculada para @'+current.user):'Compara nuevas exportaciones de una carpeta sincronizada en tu equipo.')+
 '</p></div><button class="btn" data-act="syncSetup">'+(current?'Administrar':'Configurar')+'</button></section>';
}
/**
 * Actualiza el mensaje de sincronización tanto en el estado como en los elementos visibles.
 */
function updateSync(text){
 folderSync.message=text;
 if($('#syncStatus')&&mode==='mine')$('#syncStatus').textContent=text;
 if($('#syncNote'))$('#syncNote').textContent=text;
}
/**
 * Guarda, recupera o elimina el identificador de carpeta en IndexedDB.
 * El navegador puede exigir renovar el permiso incluso si el identificador sigue almacenado.
 */
function directoryStore(action,handle){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('pulso.export.folder',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('source');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('source',action==='get'?'readonly':'readwrite'),store=tx.objectStore('source');
   const req=action==='put'?store.put(handle,'directory'):store[action]('directory');
   tx.oncomplete=()=>{db.close();resolve(req.result)};
   tx.onabort=()=>{db.close();reject(tx.error)};
  };
 });
}
/**
 * Invalida operaciones pendientes incrementando epoch y elimina la vinculación de carpeta.
 * Esto no borra las comparaciones ya importadas.
 */
function stopSync(){
 const active=data.autoLists;
 folderSync.epoch++;folderSync.handle=null;folderSync.message='';delete data.autoLists;
 if(active)directoryStore('delete').catch(()=>notify('Revoca el acceso a la carpeta en los ajustes del navegador.'));
}
/**
 * Explica la alternativa por carpeta y solicita permiso de lectura mediante el selector del navegador.
 * Esta función no conecta una cuenta de Instagram ni configura exportaciones por sí misma.
 */
function syncSetup(){
 const cfg=data.autoLists;
 dialog('Comparar desde una carpeta',
 '<p>Instagram permite consultar los totales, pero no entrega los nombres de las bajas al iniciar sesión.</p>'+
 '<ol class="noticeSteps"><li>En el <a href="https://accountscenter.instagram.com/info_and_permissions/" target="_blank" rel="noopener noreferrer">Centro de cuentas ↗</a>, busca Exportar tu información → Servicio externo.</li>'+
 '<li>Comprueba si puedes programar «Seguidores y seguidos» de todo el período. Si falta esa categoría, tendrás que aportar las listas por otra vía.</li>'+
 '<li>Selecciona una carpeta local sincronizada, exclusiva de esta cuenta. Pulso leerá solo archivos con el patrón <b>instagram-usuario-AAAA-MM-DD…zip</b> en esa carpeta.</li></ol>'+
 '<p>Se comprueba cada 5 minutos mientras Pulso está visible en Mis datos. Se necesitan dos fechas. Al vincular se reemplaza la comparación anterior con las listas de esta carpeta. Puedes tener que volver a autorizar el acceso.</p>'+
 '<form id="folderSetup"><label>Tu usuario de Instagram<input required name="handle" placeholder="@usuario" autocapitalize="none" autocomplete="off" value="'+esc(cfg?.user||'')+'"></label>'+
 '<small id="syncNote" role="status"></small>'+
 (typeof window.showDirectoryPicker==='function'?'<button class="btn wide primary">'+(cfg?'Volver a elegir carpeta':'Elegir carpeta de lectura')+'</button>':'<p>Este navegador no permite vincular carpetas. Abre Pulso en Chrome o Edge de escritorio.</p>')+
 (cfg?cta('refreshSync','Comprobar ahora')+cta('unlink','Desvincular carpeta'):'')+cta('import','Importar listas manualmente')+'</form>');
 $('#folderSetup').onsubmit=async e=>{
  e.preventDefault();
  const user=username(e.currentTarget.elements.handle.value),start=folderSync.epoch;
  if(!user){$('#syncNote').textContent='Revisa el usuario.';return}
  try{
   const handle=await window.showDirectoryPicker({mode:'read'});
   if(!modal.open||!$('#folderSetup')||start!==folderSync.epoch)return;
   folderSync.epoch++;folderSync.handle=handle;folderSync.message='';
   data.autoLists={user,stamp:''};mode='mine';relation='lost';
   if(remember)directoryStore('put',handle).catch(()=>notify('La carpeta solo estará disponible durante esta sesión.'));
   finish();checkDirectory();
  }catch(err){if(err.name!=='AbortError'&&$('#syncNote'))$('#syncNote').textContent='No se pudo acceder a la carpeta. Abre Pulso en una pestaña propia o usa la importación manual.'}
 };
}
/**
 * Selecciona las dos fechas más recientes del patrón de archivos de la cuenta elegida.
 * Ignora otras cuentas y rechaza fechas con partes duplicadas para evitar comparar listas incompletas.
 */
async function snapshots(directory,user){
 const prefix='instagram-'+user+'-',dates=new Map();
 for await(const item of directory.values()){
  const name=item.name.toLowerCase();
  if(item.kind!=='file'||!name.startsWith(prefix))continue;
  const match=name.slice(prefix.length).match(/^(\d{4}-\d{2}-\d{2})(?:[-_ ].*)?\.zip$/);
  if(!match)continue;
  const date=match[1];
  if(date>day()||day(0,date+'T12:00')!==date)continue;
  dates.set(date,dates.has(date)?null:item);
 }
 const latest=[...dates.keys()].sort().reverse().slice(0,2);
 return Promise.all(latest.map(async date=>{
  const handle=dates.get(date);
  if(!handle)throw Error('Hay varias partes para una fecha. Revisa las listas manualmente.');
  const file=await handle.getFile();
  return {date,file,key:[date,file.size,file.lastModified].join('/')};
 }));
}
/**
 * Revisa nuevos archivos cuando el modo, la visibilidad y los permisos lo permiten.
 * Usa epoch para descartar resultados de una carpeta desvinculada durante la lectura.
 * Conserva los datos previos si detecta errores o una caída inusual. Se ejecuta cada cinco minutos.
 */
async function checkDirectory(ask=false){
 const cfg=data.autoLists,epoch=folderSync.epoch;
 if(!cfg||mode!=='mine'||folderSync.busy||(!ask&&(document.hidden||modal.open)))return;
 const live=()=>epoch===folderSync.epoch&&mode==='mine'&&cfg===data.autoLists;
 folderSync.busy=true;
 try{
  const dir=folderSync.handle||await directoryStore('get');
  if(!live())return;
  if(!dir){updateSync('Vuelve a elegir la carpeta de @'+cfg.user+'.');return}
  folderSync.handle=dir;
  const permission=ask?await dir.requestPermission({mode:'read'}):await dir.queryPermission({mode:'read'});
  if(!live())return;
  if(permission!=='granted'){updateSync('Acceso pausado. Usa Administrar → Comprobar ahora.');return}
  const files=await snapshots(dir,cfg.user);
  if(!live())return;
  if(!files.length){updateSync('Esperando un ZIP de @'+cfg.user+' en la carpeta.');return}
  const [now,prior]=files,stamp=files.map(f=>f.key).join('|');
  const checked='@'+cfg.user+' · Revisado a las '+new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'});
  if(stamp===cfg.stamp){updateSync(checked+' · Sin archivos nuevos');return}
  const saved=cfg.stamp?data.connections:null;
  if((saved&&now.date<saved.current.date)||(!saved&&data.connections?.current?.date>now.date)){updateSync('La carpeta no contiene la última lista. Se conserva la comparación.');return}
  const read=async entry=>{
   const list=await readLists([entry.file]);
   if(!list.followers.length)throw Error('El archivo no contiene seguidores. Revisa la exportación.');
   return {...list,date:entry.date};
  };
  const current=await read(now);
  let previous=saved?.current.date<current.date?saved.current:saved?.previous;
  if(prior&&(!previous||prior.date>=previous.date))previous=await read(prior);
  if(!live()||modal.open&&!ask)return;
  const changes=diffLists(previous,current);
  if(previous&&changes.lost.length>Math.max(2,previous.followers.length*.35)){
   updateSync('Cambio inusual. Comprueba que las listas estén completas e impórtalas manualmente.');return;
  }
  data.connections={current,previous:previous?{date:previous.date,followers:previous.followers}:null};
  cfg.stamp=stamp;
  relation=previous?'lost':'all';
  if(ask)modal.close();
  persist();render();
  const summary=previous?changes.lost.length+' posibles bajas entre las dos listas':'Primera lista registrada. Esperando la siguiente.';
  updateSync(checked+' · '+summary);notify(summary);
 }catch(error){
  if(live())updateSync(error.constructor===Error?error.message:'No se pudo leer la carpeta. Revisa el acceso y los ZIP.');
 }finally{folderSync.busy=false}
}
// Solo comprueba archivos locales nuevos. No programa ni descarga exportaciones de Instagram.
setInterval(()=>checkDirectory(),300000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDirectory()});
window.addEventListener('load',()=>checkDirectory());
