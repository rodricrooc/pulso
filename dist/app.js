'use strict';
const localServer=Boolean(document.querySelector('script[src="/bridge.js"]'));
const $ = s => document.querySelector(s);
// Formas SVG de los iconos reutilizados por las plantillas del panel.
const paths={
 favorite:'<path d="m12 2.7 2.96 6.02 6.64.96-4.8 4.68 1.13 6.6L12 17.84l-5.93 3.12 1.13-6.6-4.8-4.68 6.64-.96Z"/>',
 music:'<path d="M9 18V6l10-2v12M9 9l10-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="16" cy="16" rx="3" ry="2"/>',
 hidden:'<path d="M3 3l18 18M10 5q7-1 12 7l-3 4M6 6l-4 6q6 10 15 6m-8-9a4 4 0 0 0 6 6"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 both:'<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
 oneway:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1m-1-10h7l-3-3m3 3-3 3"/>',
 extra:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 moon:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
 people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 4 5v1"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-4-10 10"/>',
 shield:'<path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5zM8.5 12l2.5 2.5 5-5"/>',
 bell:'<path d="M18.5 10a6.5 6.5 0 0 0-13 0c0 5-2.5 5-2.5 7h18c0-2-2.5-2-2.5-7M10 21h4M12 2v1"/>',
 down:'<path d="m6 9 6 6 6-6"/>',x:'<path d="m6 6 12 12m0-12L6 18"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4"/>',
 save:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
 eye:'<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 add:'<path d="M5 12h14M12 5v14"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>',
 star:'<path d="M10 4c1 7 2 8 8 9-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-9ZM19 2v6m-3-3h6"/>',
 trend:'<path d="m3 17 6-6 4 4 8-9m-6 0h6v6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 post:'<rect x="4" y="4" width="16" height="16" rx="3"/>',
 reel:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 9h18m-14-6 4 6m2-6 4 6m-7 3 5 2.8-5 2.8z"/>',
 story:'<circle cx="12" cy="12" r="9" stroke-dasharray="11 3"/><circle cx="12" cy="12" r="5"/>',
 insta:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".7" fill="currentColor"/>',
 up:'<path d="M5 18 18 5M7 5h11v11"/>',fall:'<path d="m5 5 13 13M7 18h11V7"/>',
 heart:'<path d="M12 21C-9 8 8-2 12 7c4-9 21 1 0 14Z"/>',
 edit:'<path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/>'
};
for(const k of ['gain','loss'])paths[k]='<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1m0-10h6'+(k==='gain'?'m-3-3v6':'')+'"/>';
const icon=(k,n=19)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[k]}</svg>`;
// Escapa texto antes de insertarlo en plantillas HTML. No se aplica a marcado de confianza.
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>n==null?'—':n.toLocaleString('es-CL'), signed=n=>(n>0?'+':'')+num(n);
const fmt=(d,options={day:'numeric',month:'short'})=>new Date(d+'T12:00').toLocaleDateString('es-CL',options).replaceAll('.','');
const day=(offset=0,origin=new Date())=>{let d=new Date(origin);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const tabs={resumen:['grid','Resumen'],conexiones:['both','Conexiones'],historias:['story','Historias'],tiktok:['story','TikTok'],audiencia:['people','Audiencia'],contenido:['image','Contenido'],privacidad:['shield','Privacidad']};
const types={reel:'Reel',post:'Publicación',story:'Historia'};
const metrics=['Seguidores','Nuevos seguidores','Dejaron de seguirte','Visitas al perfil'];
let measure='gain';
const titles=['Un lago entre montañas','Colores de la costa italiana','Al pie de la cumbre','Un día en la playa','Viaje al atardecer','Refugio frente al lago','La ruta de los lagos','La primera luz del día','Noches bajo las estrellas','Camino al mirador','Recuerdos de París','El desierto al atardecer'];
const sum=(a,k)=>a.reduce((t,v)=>t+v[k],0);
/**
 * Genera registros ficticios para explorar el dashboard. Las cifras de esta función son de demostración.
 * La vista Mis datos usa otro objeto y permite aportar registros propios.
 */
function sample(){
 let total=10070;
 const days=Array.from({length:180},(_,i)=>{
 const j=i-150;
 const gain=[21,32,27,46,54,36,32,42,39,67,52,43,50,37,35,59,87,68,60,64,47,53,76,66,84,105,83,74,87,97][j]??Math.round(20+10*Math.sin(i*1.38)+i*.1);
 const loss=[8,12,10,17,12,15,9,7,16,13,18,10,12,20,14,11,19,13,18,8,15,12,17,20,14,24,20,14,11,18][j]??(7+i*7%11);
 const visits=Math.round(gain*3.7+60*Math.cos(i*2.3)+72);
 total+=gain-loss;return {date:day(i-180),total,gain,loss,visits}});
 const posts=Array.from({length:36},(_,i)=>({id:i+1,date:day(-1-Math.floor(i/12)*30-[2,5,0,8,13,3,17,11,20,6,24,28][i%12]),type:['reel','post','story','reel','post','story'][i%6],title:titles[i%12],pic:1+i%12,time:['19:30','18:15','12:45','19:00','13:30','16:00','10:30','21:00','11:15','18:30','08:00','15:00'][i%12],reach:[28450,21304,18430,15340,14856,12042,10912,9780,8430,7630,6510,4810][i%12]-Math.floor(i/12)*1100,interactions:[2418,1893,658,1945,957,723,1013,949,446,530,388,245][i%12]-Math.floor(i/12)*100}));
 return {days,posts};
}
// demo permite explorar ejemplos. data contiene registros propios y mode selecciona cuál mostrar.
const demo=sample(), key='pulso.local.1', empty=()=>({days:[],posts:[]});
let data=empty(),mode='demo',remember=true,read='',period=30,group=1,filter='all',sort='reach',page,db,end,rows,posts,alerts;
try{const state=JSON.parse(localStorage.getItem(key));if(state)({data,mode,read}=state)}catch{remember=false}
/**
 * Guarda métricas, preferencias y listas en localStorage si el usuario activó el guardado.
 * En el entorno Python excluye favoritos, que pertenecen a SQLite. Un fallo de cuota desactiva el guardado.
 */
function persist(){
 try{
  const copy={...data};
  if(localServer){delete copy.storyFavorites;delete copy.tiktok}
  if(remember)localStorage.setItem(key,JSON.stringify({data:copy,mode,read}));else localStorage.removeItem(key)
 }
 catch{remember=false;notify('El navegador no pudo guardar los datos. Esta sesión será temporal.')}
}
const field=(label,name,type,value='',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" required ${extra}></label>`;
const select=(label,id,items,chosen)=>`<label class="select">${id==='period'?icon('calendar',18):''}<select id="${id}" aria-label="${label}">${Object.entries(items).map(([k,v])=>`<option value="${k}" ${String(chosen)===k?'selected':''}>${v}</option>`).join('')}</select>${icon('down',16)}</label>`;
/**
 * Selecciona días dentro del período visible. offset permite consultar el período anterior con igual duración.
 */
function range(n,offset=0){return db.days.filter(r=>r.date>day(-n-offset,end+'T12:00')&&r.date<=day(-offset,end+'T12:00'))}
const between=(p,n)=>p.date>day(-n,end+'T12:00')&&p.date<=end;
/**
 * Resume una serie en cuatro valores. El total usa el último día y altas, bajas y visitas se suman.
 * Cuando no hay registros devuelve null para mostrar ausencia de datos.
 */
function info(a){return a.length?[a.at(-1).total,sum(a,'gain'),sum(a,'loss'),sum(a,'visits')]:[null,null,null,null]}
/**
 * Calcula variación porcentual cuando existe una referencia distinta de cero.
 * Devuelve null si no hay base suficiente para calcularla.
 */
function delta(v,prev){return v==null||!prev?null:(v-prev)*100/prev}
const percent=v=>Math.abs(v).toLocaleString('es-CL',{maximumFractionDigits:1})+' %';
/**
 * Busca variaciones inusuales en los registros disponibles y prepara los avisos del panel.
 * Estas alertas describen cifras registradas y no son avisos de historias nuevas.
 */
function notices(){
 const list=[];
 for(const r of rows.slice().reverse()){
 const last=db.days.filter(d=>d.date<r.date&&d.date>=day(-7,r.date+'T12:00'));
 if(last.length!==7) continue;
 for(const [k,title] of [['gain','Nuevos seguidores'],['loss','Bajas'],['visits','Visitas al perfil']]){
 const avg=sum(last,k)/7;
 if(r[k]>=5&&r[k]>avg*1.5)list.push({date:r.date,title,body:`${num(r[k])} el ${fmt(r.date)}. El promedio de los 7 días anteriores fue de ${num(Math.round(avg))}.`});
 }}
 return list;
}
/**
 * Construye las tarjetas de métricas y su comparación con el período anterior.
 * Las plantillas combinan los valores ya filtrados y sus etiquetas.
 */
function cards(){
 const now=info(rows),prior=info(range(period,period));
 return '<div class="cards">'+metrics.map((name,i)=>{
 const v=now[i],p=prior[i],d=rows.length===period&&range(period,period).length===period?delta(v,p):null;
 return `<button class="panel kpi" data-act="metric" data-id="${i}">
 <span class="label">${name}${i===3?icon('info',15):''}</span>
 <strong>${num(v)}</strong>${d===null?'':`<small>${signed(v-p)} <span>vs. anterior</span></small>`}
 <span class="compare" title="Respecto al período anterior">${d===null?'':`<b class="${(i===2?d>0:d<0)?'bad':''}">${icon(d<0?'fall':'up',14)}${percent(d)}</b>`}</span></button>`}).join('')+'</div>';
}
const blank=t=>`<div class="blank">${t}</div>`;
/**
 * Prepara el contenedor del gráfico y los controles para cambiar su agrupación y métrica.
 */
function graph(){
 return `<section class="panel chart"><div class="heading"><div><h2>Crecimiento de seguidores</h2>
 <strong id="chartTotal">${num(info(rows)[measure==='gain'?1:2])}</strong></div>
 <div class="chartControls">${select('Métrica','measure',{gain:'Ganados',loss:'Perdidos'},measure)}${select('Agrupar por','group',{1:'Diario',7:'Semanal'},group)}</div></div>
 <div id="plot" role="group" aria-label="Variación de seguidores por fecha"></div></section>`;
}
/**
 * Dibuja el gráfico SVG con las medidas actuales del contenedor y las series filtradas.
 * Se vuelve a ejecutar al cambiar la ventana o los controles del gráfico.
 */
function draw(){
 const plot=$('#plot');if(!plot)return;
 $('#chartTotal').textContent=num(info(rows)[measure==='gain'?1:2]);
 if(!rows.length){plot.innerHTML=blank('Registra un día para ver el gráfico.');return}
 const buckets=new Map(),start=day(1-period,end+'T12:00');
 for(const r of rows){
 const id=Math.floor((Date.parse(r.date)-Date.parse(start))/86400000/group);
 if(!buckets.has(id))buckets.set(id,[]);
 buckets.get(id).push(r)}
 const series=[...buckets.values()].map(a=>({date:fmt(a[0].date)+(a.length>1?' – '+fmt(a.at(-1).date):''),gain:sum(a,'gain'),loss:sum(a,'loss')}));
 const W=plot.clientWidth,H=plot.clientHeight,max=Math.max(...series.map(d=>d[measure]),4);
 const base=10**Math.floor(Math.log10(max/4)),step=Math.ceil(max/4/base)*base;
 const left=String(num(step*4)).length*8+13,right=W-23,bottom=H-31,top=12;
 const x=i=>series.length===1?(left+right)/2:left+i*(right-left)/(series.length-1),y=n=>bottom-(bottom-top)*n/(step*4);
 const ticks=Array.from({length:5},(_,i)=>`<text x="${left-12}" y="${y(i*step)+4}" text-anchor="end">${num(i*step)}</text><path d="M${left} ${y(i*step)}H${right}" stroke="var(--grid)" stroke-dasharray="4 4"/>`).join('');
 const count=Math.min(series.length,W<490?4:7);
 let labels=Array.from({length:count},(_,i)=>Math.round(i*(series.length-1)/(count-1||1))).map(i=>`<text class="tickDate" x="${x(i)}" y="${H-5}" text-anchor="middle">${series[i].date.split(' – ')[0]}</text>`).join('');
 plot.innerHTML=`<svg width="100%" height="100%" aria-hidden="true">${ticks}${labels}${[measure].map((k,i)=>{
 const c='var(--line)',line=series.map((d,j)=>(j?'L':'M')+x(j)+','+y(d[k])).join(' ');
 return `<defs><linearGradient id="fill${i}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".30"/><stop offset="1" stop-color="${c}" stop-opacity=".01"/></linearGradient></defs><path class="wash" fill="url(#fill${i})" d="${line} L${x(series.length-1)} ${bottom} H${x(0)}Z"/><path class="trace" pathLength="1" d="${line}" fill="none" stroke="${c}" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(series.length-1)}" cy="${y(series.at(-1)[k])}" r="4" fill="${c}" stroke="white" stroke-width="2"/>`}).join('')}<g id="guide"></g></svg><input aria-label="Explorar gráfico por fecha" type="range" min="0" max="${series.length-1}" value="0"><div class="tip" hidden></div>`;
 const input=plot.querySelector('input'),tip=plot.querySelector('.tip');
 input.style.left=left-8+'px';input.style.width=right-left+16+'px';
 function show(i){let d=series[i];
 const cursor=Math.max(32,Math.min(W-32,x(i)));
 plot.querySelectorAll(".tickDate").forEach(t=>t.style.visibility=W>540&&Math.abs(+t.getAttribute("x")-cursor)<60?"hidden":"visible");input.value=i;input.setAttribute('aria-valuetext',d.date+', '+d.gain+' ganados, '+d.loss+' perdidos');
 tip.innerHTML=`<b>${d.date}</b><div>● &nbsp;${measure==='gain'?'Ganados':'Perdidos'} &nbsp; <strong>${num(d[measure])}</strong></div>`;tip.hidden=false;
 tip.style.left=Math.min(W-tip.offsetWidth,Math.max(0,x(i)+(x(i)>W*.55?-tip.offsetWidth-12:12)))+'px';
 $('#guide').innerHTML=`<path d="M${x(i)} 8V${bottom}" stroke="var(--text)" stroke-dasharray="4 3"/>${W>540?`<rect x="${cursor-31}" y="${H-23}" width="62" height="23" rx="11.5" fill="var(--ink)"/><text x="${cursor}" y="${H-7}" text-anchor="middle" style="fill:var(--panel)">${d.date.split(" – ")[0]}</text>`:""}`+[measure].map(k=>`<circle cx="${x(i)}" cy="${y(d[k])}" r="5" fill="var(--ink)" stroke="var(--panel)" stroke-width="2"/>`).join('')}
 plot.onpointermove=e=>show(Math.max(0,Math.min(series.length-1,Math.round((e.clientX-plot.getBoundingClientRect().left-left)/(right-left)*(series.length-1)))));
 input.oninput=input.onfocus=()=>show(+input.value);
 const initial=Math.floor((series.length-1)*.24);
 plot.onpointerleave=input.onblur=()=>{tip.hidden=true;plot.querySelectorAll('.tickDate').forEach(t=>t.style.visibility='');$('#guide').innerHTML=''};
 if(W>550&&series.length>5)show(initial);
}
/**
 * Construye el resumen semanal a partir de los días disponibles, indicando cuánto del período está registrado.
 */
function week(){
 const a=range(7),net=sum(a,'gain')-sum(a,'loss'),past=range(7,7),change=net-(sum(past,'gain')-sum(past,'loss'));
 const note=a.length===7&&past.length===7?(change===0?'Igual que la semana anterior':num(Math.abs(change))+(change>0?' más':' menos')+' que la semana anterior'):a.length+' de 7 días registrados';
 return `<section class="week">${landscape}
 <div class="heading"><h2>Balance semanal</h2><p>${fmt(day(-6,end+'T12:00'))} – ${fmt(end)}</p></div>
 <div class="weekstat"><strong>${a.length?signed(net):'—'}</strong><span>seguidores netos</span></div>
 <p class="note">${note}</p>
 <button class="btn" data-act="weekly">Ver resumen ${icon('arrow',15)}</button></section>`;
}
/**
 * Filtra contenidos por tipo y ordena una copia por la métrica elegida sin alterar la colección original.
 */
function ordered(){return posts.filter(p=>filter==='all'||p.type===filter).sort((a,b)=>b[sort]-a[sort])}
/**
 * Construye tarjetas del contenido registrado. Las imágenes de demo acompañan ejemplos ficticios.
 */
function gallery(full=false){
 const list=full?ordered():posts.slice().sort((a,b)=>b.reach-a.reach);
 return `<section class="panel gallery"><div class="heading"><h2>${full?'Rendimiento por contenido':'Contenido destacado'}</h2>${full?'':`<a href="#contenido">Ver todo ${icon("arrow",16)}</a>`}</div>
 ${full?`<div class="tools"><div class="pills">${Object.entries({all:'Todo',reel:'Reels',post:'Publicaciones',story:'Historias'}).map(([k,v])=>`<button data-act="filter" data-id="${k}" aria-pressed="${k===filter}">${v}</button>`).join('')}</div>${select('Ordenar por','sort',{reach:'Alcance',interactions:'Interacciones'},sort)}</div>`:''}
 <div class="tiles">${list.slice(0,full?list.length:4).map(p=>`<button class="tile" data-act="post" data-id="${p.id}"><div class="photo">${p.pic?`<img alt="" src="demo.svg">`:`<span>${icon(p.type,40)}</span>`}<i aria-label="${types[p.type]}">${icon(p.type,18)}</i><b>${icon(!full||sort==='reach'?'eye':'heart',16)} ${num(full?p[sort]:p.reach)}</b></div><strong>${esc(p.title)}</strong><small>${types[p.type]} · ${fmt(p.date)}</small></button>`).join('')}</div>${list.length?'':blank('No hay contenido de este tipo en el período.')}</section>`;
}
/**
 * Agrupa las interacciones registradas por hora para sugerir una franja de publicación.
 * La recomendación depende de los datos aportados, no consulta estadísticas de la red.
 */
function hours(){
 const values=Array.from({length:8},(_,i)=>{let items=posts.filter(p=>Math.floor(+p.time.slice(0,2)/3)===i);return {h:i*3,n:items.length,v:sum(items,'interactions')/(items.length||1)}});
 const best=values.reduce((a,b)=>a.v>b.v?a:b);
 return `<section class="panel hours"><div class="heading"><h2>Mejor hora para publicar</h2><button class="bare" data-act="time" aria-label="Cómo se calcula el horario">${icon('info',18)}</button></div>
 ${best.v?`<strong>${String(best.h).padStart(2,'0')}:00 – ${best.h+3}:00</strong><p>Mayor promedio de interacciones</p>
 <div class="bars">${values.map(t=>`<button data-act="slot" data-id="${t.h}" aria-label="${t.h} h · ${t.n} contenidos"><i style="height:${Math.max(4,t.v/best.v*100)}%;background:${t===best?'var(--accent)':t.n?'var(--bar)':'var(--grid)'}"></i><small>${t.h}h</small></button>`).join('')}</div><small>Según ${posts.length} contenidos del período</small>`:blank('Agrega contenido con interacciones para calcular un horario.')}</section>`;
}
/**
 * Explica el almacenamiento y ofrece controles para desconectar la vista o borrar los datos del navegador.
 * En modo Python los favoritos se administran en la pantalla inicial.
 */
function privacy(){return `<section class="panel settings"><h2>${icon('shield',24)} Tus datos en Pulso</h2>
 <p>${mode==='demo'?'Estás viendo un perfil ficticio.':mode==='mine'?'Estás usando tus registros manuales.':'El panel está desconectado.'} Esta versión funciona sin acceso a tu cuenta de Instagram.</p>
 <div><article><h3>Datos de actividad</h3><p>Con el guardado activo, este navegador conserva tus métricas, las dos últimas listas de seguidores y tus seguidos actuales. ${localServer?'Los favoritos se comparten entre navegadores de este equipo.':'Los favoritos también se guardan aquí.'} Los visores externos reciben tu IP y el perfil que abres.</p></article><button class="btn" data-act="manage">Mis datos</button></div>
 <div><article><h3>Guardar en este dispositivo</h3><p>Si lo desactivas, se elimina la copia local y se desvincula la carpeta de exportaciones. Tus datos seguirán disponibles hasta cerrar o recargar esta página.</p></article><input aria-label="Guardar en este dispositivo" type="checkbox" id="remember" ${remember?'checked':''}></div>
 <div><article><h3>¿Quién vio tu perfil?</h3><p>Instagram solo ofrece visitas agregadas al perfil.</p></article><button data-act="metric" data-id="3" class="btn">Más información</button></div>
 <div><article><h3>Desconectar el panel</h3><p>Oculta la vista actual, desvincula la carpeta y conserva los registros guardados. No protege los datos con contraseña.</p></article><button class="btn" data-act="disconnect" ${mode==='off'?'disabled':''}>Desconectar</button></div>
 <div><article><h3>Borrar mis datos</h3><p>Elimina tus registros y preferencias de Pulso en este navegador.</p></article><button class="btn danger" data-act="erase">Borrar datos</button></div></section>`}
/**
 * Presenta los registros diarios en una tabla y permite editarlos en el modo de datos propios.
 */
function dailyHistory(){
 return `<section class="panel history"><h2>Registro diario</h2><div class="scroll"><table><thead><tr><th>Fecha</th><th>Seguidores</th><th>Ganados</th><th>Perdidos</th><th>Balance</th><th>Visitas</th>${mode==='mine'?'<th>Editar</th>':''}</tr></thead><tbody>${rows.slice().reverse().map(d=>`<tr><td>${fmt(d.date)}</td><td>${num(d.total)}</td><td>${num(d.gain)}</td><td>${num(d.loss)}</td><td>${signed(d.gain-d.loss)}</td><td>${num(d.visits)}</td>${mode==='mine'?`<td><button class="bare" aria-label="Editar ${fmt(d.date)}" data-act="daily" data-id="${d.date}">${icon('edit')}</button></td>`:''}</tr>`).join('')}</tbody></table></div></section>`;
}
/**
 * Busca perfiles por usuario exacto o enlace y ofrece también secciones y acciones del panel.
 */
function searchPanel(){
 dialog('Buscar en Pulso',`<input id="query" placeholder="@usuario, enlace o sección…" aria-label="Buscar perfil o sección" autocomplete="off" type="search"><div id="suggestions"></div>`);
 const entries=Object.entries(tabs).map(([k,[ic,title]])=>[title,ic,k]);
 if(mode!=='off')entries.push(['Dejaron de seguirte','loss','conexiones','lost'],['No te siguen de vuelta','oneway','conexiones','oneWay'],['Importar listas','add','','import'],['Resumen semanal','calendar','','weekly']);
 entries.push(['Favoritos de historias','favorite','historias'],['Alertas','bell','','alerts'],['Cuenta y privacidad','insta','','manage']);
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const input=$('#query');
 input.oninput=()=>{
  // Admite nombres exactos o enlaces de perfil sin exigir guardarlos previamente.
  const raw=input.value.trim(),ig=raw?username(raw):'',tt=raw?ttName(raw):'';
  const profiles=[['Instagram',ig,'historias'],['TikTok',tt,'tiktok']].filter(([,name])=>name).map(([network,name,tab])=>`<a href="${location.pathname}?user=${encodeURIComponent(name)}#${tab}">${icon('people')}Ver @${esc(name)} en ${network}</a>`).join('');
  $('#suggestions').innerHTML=profiles+entries.filter(([t])=>normalize(t).includes(normalize(input.value.trim()))).map(([title,ic,k,act])=>k?`<a href="#${k}" data-act="jump" data-id="${act||''}">${icon(ic)}${title}</a>`:`<button data-act="${act}">${icon(ic)}${title}</button>`).join('')||blank('Escribe un @usuario, enlace de perfil o nombre de sección.');
 };
 input.onkeydown=e=>{if(e.key==='Enter')$('#suggestions a, #suggestions button')?.click()};
 input.oninput();input.focus();
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!modal.open){e.preventDefault();searchPanel()}
});
/**
 * Reconstruye menú, cuenta y controles de tema según la pantalla y el modo actual.
 */
function navigation(){
 const dark=document.documentElement.dataset.theme==='dark';
 const unread=alerts.length&&read!==mode+JSON.stringify(alerts);
 const link=k=>`<a href="#${k}" title="${tabs[k][1]}" ${(page===k||page==='tiktok'&&k==='historias')?'aria-current="page"':''}>${icon(tabs[k][0],19)}<span>${tabs[k][1]}</span></a>`;
 const label=mode==='demo'?'@sofiaviaja':mode==='mine'?'Mi cuenta':'Sin conexión';
 $('#quick').innerHTML=`<button data-act="search" aria-label="Buscar en Pulso">${icon('search',17)}<span>Buscar...</span><kbd>${/Mac|iPhone/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button>`;
 const extraLinks=['audiencia','contenido','privacidad'].map(link).join('');
 const savedLink=localServer?`<a href="/" title="Favoritos">${icon('favorite',19)}<span>Favoritos</span></a>`:'';
 $('nav').innerHTML=`<small>Espacio de trabajo</small>${savedLink}${link('historias')}${link('conexiones')}<small>Análisis</small>${link('resumen')}<div class="navDesktop">${extraLinks}</div><details class="navMore"><summary>${icon('extra',18)}<span>Más</span></summary><div>${extraLinks}</div></details>`;
 $('#sideWeek').innerHTML=mode!=='off'&&['resumen','audiencia','contenido'].includes(page)?week():'';
 $('#account').innerHTML=`
 <button class="bare bell ${unread?'unread':''}" title="Alertas" data-act="alerts" aria-label="Alertas${unread?', hay novedades':''}">${icon('bell')}</button>
 <div class="theme">${['Claro','Oscuro'].map((name,i)=>`<button class="bare" data-act="theme" data-id="${i?'dark':'light'}" aria-pressed="${dark===!!i}" aria-label="Modo ${name.toLowerCase()}" title="Modo ${name.toLowerCase()}">${icon(i?'moon':'sun')}</button>`).join('')}</div>
 <button class="profile" data-act="manage" title="Cambiar cuenta y privacidad" aria-label="${label}, cuenta y privacidad"><span class="avatar">${mode==='demo'?'<img src="demo.svg" alt="">':icon('insta',18)}</span><span>${label}<small>${mode==='demo'?'Cuenta demo':mode==='mine'?'Registro manual':'Elegir cuenta'}</small></span>${icon('down',15)}</button>`;
}
/**
 * Actualiza el tema y sus botones. Guarda la elección solo si el guardado local está activado.
 */
function setTheme(theme){
 document.documentElement.dataset.theme=theme;
 document.querySelectorAll('.theme button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===theme));
 try{if(remember)localStorage.setItem('pulso.noir.theme',theme);else localStorage.removeItem('pulso.noir.theme')}catch{}
}
/**
 * Aplica animaciones de entrada y de cifras tras renderizar, respetando la preferencia de movimiento reducido.
 */
function motion(previousPage,previousValues){
 const main=$('#main');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const enter=page!==previousPage;
 if(enter){
  main.querySelectorAll('.title,.kpi,.columns,.settings,.history,.shortcuts,.connections,.storyHero,.helpGrid').forEach((el,i)=>{
   el.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{delay:Math.min(i,4)*28,duration:300,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'});
  });
 }
 const values=info(rows);
 if(enter||values.some((v,i)=>v!==previousValues[i])){
  main.querySelectorAll('#plot>svg, .bars').forEach(el=>el.classList.add('reveal'));
  main.querySelectorAll('.kpi strong').forEach((el,i)=>{
   const target=values[i],start=enter?0:previousValues[i]??0;
   if(target==null||target===start)return;
   const t0=performance.now();
   function tick(now){
    if(!el.isConnected)return;
    const t=Math.min(1,Math.max(0,(now-t0)/620));
    el.textContent=num(Math.round(start+(target-start)*(1-(1-t)**4)));
    if(t<1)requestAnimationFrame(tick);
   }
   requestAnimationFrame(tick);
  });
 }
}
/**
 * Renderiza la pantalla elegida en el fragmento de la URL y prepara sus datos derivados.
 * Selecciona demo, datos propios o vista desconectada, actualiza navegación y luego dibuja el contenido.
 */
function render(){
 const previousPage=page,previousValues=info(rows||[]);
 page=location.hash.slice(1);if(!Object.hasOwn(tabs,page))page='resumen';
 db=mode==='demo'?demo:mode==='mine'?data:empty();
 end=mode==='demo'?day(-1):day();rows=range(period);posts=db.posts.filter(p=>between(p,period));alerts=notices();
 document.title='Pulso · '+tabs[page][1];
 navigation();
 const home=page==='resumen',aud=page==='audiencia',priv=page==='privacidad',social=page==='conexiones',viewer=page==='historias'||page==='tiktok',active=mode!=='off'&&!priv&&!viewer&&!social;
 const fromLists=mode==='mine'&&data.connections&&!rows.length&&(home||aud);
 if(!social||mode==='off')results={};
 $('#main').innerHTML=`<div class="title"><div><h1>${viewer?'Historias':tabs[page][1]}</h1>${active?`<p>${mode==='demo'?'Datos de ejemplo · ':''}${fmt(day(1-period,end+'T12:00'),{day:'numeric',month:'long'})} – ${fmt(end,{day:'numeric',month:'long',year:'numeric'})}</p>`:''}</div>
 ${social&&localServer?'<a class="btn" href="/#comparar">Comparar listas</a>':''}
 ${active?`<div class="actions">${select('Período','period',{7:'Últimos 7 días',30:'Últimos 30 días',90:'Últimos 90 días'},period)}<button class="btn primary" data-act="export" ${!rows.length&&!posts.length?'disabled':''}>${icon('save',18)}Exportar</button></div>`:''}</div>
 ${active&&mode==='mine'?`<div class="entry"><span>${fromLists?'Cifras de tus listas importadas · sin registros diarios en este período':`${rows.length} de ${period} días registrados · ${posts.length} contenidos`}</span><button class="btn" data-act="daily">${icon('add')} Registrar día</button><button class="btn" data-act="create">${icon('add')} Agregar contenido</button></div>`:''}
 ${priv?privacy():viewer?storyNetworks():social&&mode!=='off'?connections():mode==='off'?'<section class="panel off"><h2>Panel desconectado</h2><button class="btn primary" data-act="manage">Elegir vista</button></section>':`
 ${home||aud?(fromLists?listCards():cards())+`<div class="analysis">${graph()}</div><div class="mobileWeek">${week()}</div>`+(home?accessRow():''):''}
 ${aud?dailyHistory():`<div class="columns ${home?'':'full'}">${gallery(!home)}${hours()}</div>`}`}`;
 if($('#matches')){batch=50;matches()}
 draw();motion(previousPage,previousValues);
}
const modal=$('#modal');
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()});
/**
 * Actualiza el diálogo compartido, lo abre si estaba cerrado y devuelve el desplazamiento al inicio.
 */
function dialog(title,html){
 modal.innerHTML=`<div class="heading"><h2 id="dialogtitle">${title}</h2><button data-act="close" aria-label="Cerrar" class="bare">${icon('x',23)}</button></div>`+html;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
let timer;function notify(s){$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',4000)}
const detail=(label,v)=>`<div class="detail"><span>${label}</span><strong>${v}</strong></div>`;
const cta=(action,label,extra='')=>`<button type="button" data-act="${action}" class="btn wide ${extra}">${label}</button>`;
const dateField=d=>field('Fecha','date','date',d||day(),'max="'+day()+'"');
const amount=(label,k,v)=>field(label,k,'number',v,'min="0" max="9999999999" inputmode="numeric"');
/**
 * Construye el formulario para un registro diario o una publicación y procesa su creación o edición.
 */
function form(kind,id){
 const isDay=kind==='daily',old=isDay?data.days.find(r=>r.date===id):data.posts.find(p=>p.id===+id);
 dialog(old?'Editar registro':isDay?'Registrar día':'Agregar contenido',`<form id="edit">${dateField(old?.date)}
 ${isDay?`<div class="formgrid">${['total','gain','loss','visits'].map((k,i)=>amount(metrics[i],k,old?.[k])).join('')}</div><p>Ingresa el total al cierre y los cambios de ese día.</p>`:
 `${field('Título','title','text',old?.title,'maxlength="70" pattern=".*\\S.*"')}<div class="formgrid"><label>Formato<select name="type">${Object.entries(types).map(([k,name])=>`<option value="${k}" ${old?.type===k?'selected':''}>${name}</option>`).join('')}</select></label>${field('Hora local','time','time',old?.time)}${amount('Alcance','reach',old?.reach)}${amount('Interacciones','interactions',old?.interactions)}</div>`}
 <button class="btn wide primary">Guardar</button>${old?cta('remove','Eliminar registro','danger'):''}</form>`);
 const f=$('#edit');
 if(old)f.querySelector('[data-act=remove]').onclick=()=>{if(confirm('¿Eliminar este registro?')){if(isDay)data.days=data.days.filter(d=>d!==old);else data.posts=data.posts.filter(p=>p!==old);finish('Registro eliminado')}};
 f.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));for(const k of isDay?['total','gain','loss','visits']:['reach','interactions'])v[k]=+v[k];
 if(isDay){
 if(data.days.some(d=>d.date===v.date&&d!==old)){f.elements.date.setCustomValidity('Ya hay un registro para esa fecha. Puedes editarlo desde Audiencia.');f.elements.date.reportValidity();f.elements.date.oninput=()=>f.elements.date.setCustomValidity('');return}
 if(old)Object.assign(old,v);else data.days.push(v);data.days.sort((a,b)=>a.date.localeCompare(b.date))
 }else{if(old)Object.assign(old,v);else data.posts.push({...v,id:Date.now()});filter='all'}
 if(!between(v,period))period=90;
 finish(between(v,period)?'Registro guardado':'Guardado fuera de los últimos 90 días')};
}
/**
 * Cierra el diálogo, persiste los cambios y renderiza el estado actualizado antes de mostrar un aviso.
 */
function finish(message){modal.close();persist();render();if(message)notify(message)}
/**
 * Genera un CSV con los registros visibles y solicita su descarga mediante un enlace Blob.
 * Protege títulos que podrían interpretarse como fórmulas al abrir el CSV en una planilla.
 */
function exportData(){
 const csv=[['Fecha','Seguidores','Ganados','Perdidos','Visitas al perfil','Tipo','Contenido','Hora','Alcance','Interacciones'],...rows.map(r=>[r.date,r.total,r.gain,r.loss,r.visits]),...posts.map(p=>[p.date,'','','','',types[p.type],/^[\s]*[=+@-]/.test(p.title)?"'"+p.title:p.title,p.time,p.reach,p.interactions])];
 const blob=new Blob(['\ufeff'+csv.map(row=>Array.from({length:10},(_,i)=>'"'+String(row[i]??'').replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8;'});
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='Pulso-'+(mode==='demo'?'demo-':'')+period+'d-'+end+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
// Delegación de clics. data-act identifica la acción y data-id el registro o usuario elegido.
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,id}=b.dataset;
 switch(act){
 case 'theme':setTheme(id);break;
 case 'import':showImport();break;
 case 'viewList':relation=id;location.hash='conexiones';break;
 case 'lost':case 'oneWay':relation=act;break;
 case 'relation':relation=id;render();$('.categories [aria-pressed=true]').focus({preventScroll:true});break;
 case 'more':batch+=50;matches();break;
 case 'syncSetup':syncSetup();break;
 case 'refreshSync':mode='mine';checkDirectory(true);break;
 case 'unlink':stopSync();finish('Carpeta desvinculada. Se conservan las listas importadas.');break;
 case 'saveStory':saveStory(id);break;
 case 'forget':dialog('¿Borrar listas?',`<p>Se eliminarán los nombres y la comparación guardada. Conservarás tus demás registros.</p>${cta('forgetYes','Borrar listas','danger')}${cta('close','Cancelar')}`);break;
 case 'forgetYes':stopSync();delete data.connections;results={};finish('Listas eliminadas');break;
 case 'favorite':toggleFavorite(id,b);break;
 case 'storyAlerts':storyAlerts(id);break;
 case 'collapse':{
  const closed=document.body.classList.toggle('collapsed');
  b.setAttribute('aria-expanded',!closed);b.setAttribute('aria-label',closed?'Expandir menú':'Contraer menú');draw();break;
 }
 case 'jump':modal.close();if(id){relation=id;if(page==='conexiones')render()}break;
 case 'search':searchPanel();break;
 case 'close':modal.close();break;
 case 'manage':dialog('Cuenta y privacidad',`<div class="accountView"><div><p>Elige los datos que quieres ver.</p>${cta('mine','Usar mis datos','primary')}${cta('import','Importar seguidores y seguidos')}${cta('demo','Ver cuenta demo')}${mode!=='off'?cta('weekly','Resumen semanal'):''}<a class="privacy-link" href="#privacidad" data-act="close">Privacidad y almacenamiento</a></div>${landscape}</div>`);break;
 case 'mine':case 'demo':case 'disconnect':if(act==='disconnect')stopSync();mode=act==='disconnect'?'off':act;filter='all';read='';location.hash='resumen';finish();if(mode==='mine')checkDirectory();break;
 case 'erase':dialog('¿Borrar tus datos de Pulso?',`<p>Se eliminarán ${data.days.length} registros diarios, ${data.posts.length} contenidos, tus listas importadas y las preferencias de este navegador. ${localServer?'Los favoritos del equipo se eliminan desde Inicio.':'También se quitarán los favoritos.'} Esta acción es irreversible.</p>${cta('confirm','Borrar definitivamente','danger')}${cta('close','Cancelar')}`);break;
 case 'confirm':ttCurrent='';stopSync();data=localServer?{...empty(),storyFavorites:data.storyFavorites,tiktok:data.tiktok}:empty();mode='off';read='';remember=false;setTheme('light');finish('Datos eliminados de Pulso');break;
 case 'alerts':read=mode+JSON.stringify(alerts);persist();$('.bell').classList.remove('unread');$('.bell').setAttribute('aria-label','Alertas');dialog('Alertas de actividad',`<a class="btn wide" href="#historias" data-act="close">${icon('favorite',17)} Favoritos y avisos de historias</a><p>Se destacan cifras de al menos 5 que superan en más de un 50 % el promedio de los siete días anteriores.</p>${alerts.map(a=>`<article class="alert"><h3>${a.title}</h3><p>${a.body}</p></article>`).join('')||blank('Sin alertas para este período.')}`);break;
 case 'metric':if(id==='2'){relation='lost';location.hash='conexiones';break}dialog(metrics[id],`<p>${['Total registrado al cierre del último día disponible.','Cuentas que empezaron a seguirte durante los días registrados.','Seguidores perdidos durante los días registrados.','Instagram cuenta las visitas al perfil, incluidas las repetidas. Su API no revela los nombres de quienes lo visitaron. Ver una historia o dar un me gusta tampoco demuestra una visita al perfil.'][id]}</p>${mode==='off'?'':detail('Últimos '+period+' días',num(info(rows)[id]))+detail('Período anterior',num(info(range(period,period))[id]))}${id==='3'?'<a class="privacy-link" target="_blank" rel="noopener" href="https://developers.facebook.com/docs/graph-api/reference/shadow-ig-user/insights/">Consultar documentación de Meta</a>':''}`);break;
 case 'weekly':{let a=range(7),p=db.posts.filter(p=>between(p,7)).sort((a,b)=>b.reach-a.reach)[0];
 dialog('Tu resumen semanal',`<p>${fmt(day(-6,end+'T12:00'))} – ${fmt(end)} · ${a.length} de 7 días registrados</p>${detail('Seguidores netos',a.length?signed(sum(a,'gain')-sum(a,'loss')):'—')}${detail('Ganados',num(info(a)[1]))}${detail('Perdidos',num(info(a)[2]))}${detail('Visitas al perfil',num(info(a)[3]))}${p?`<article class="alert"><h3>Mayor alcance de la semana</h3><p>${esc(p.title)} · ${num(p.reach)} cuentas alcanzadas</p></article>`:''}`);break}
 case 'time':dialog('Tu mejor horario','<p>Agrupamos el contenido de este período en bloques de tres horas según la hora local de publicación. Destacamos el bloque con más interacciones en promedio por contenido. Toca una barra para consultar la muestra.</p>');break;
 case 'slot':{const a=posts.filter(p=>Math.floor(+p.time.slice(0,2)/3)*3===+id);dialog(`${id}:00 – ${+id+3}:00`,detail('Contenidos',a.length)+detail('Interacciones promedio',a.length?num(Math.round(sum(a,'interactions')/a.length)):'—'));break}
 case 'post':{const p=db.posts.find(v=>v.id===+id);dialog(esc(p.title),`<p>${types[p.type]} · ${fmt(p.date)} · ${p.time}</p>${p.pic?`<img class="hero" alt="" src="demo.svg">`:''}${detail('Cuentas alcanzadas',num(p.reach))}${detail('Interacciones',num(p.interactions))}${detail('Interacciones / alcance',p.reach?percent(p.interactions*100/p.reach):'—')}${mode==='mine'?`<button class="btn wide" data-act="create" data-id="${id}">Editar contenido</button>`:''}`);break}
 case 'filter':filter=id;$('.gallery').outerHTML=gallery(true);$('.pills [aria-pressed=true]').focus({preventScroll:true});break;
 case 'export':exportData();break;
 case 'daily':case 'create':form(act,id);break;
 }
});
// Cada control cambia su estado y vuelve a dibujar solo la parte que necesita actualizarse.
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='period')period=+t.value;else if(t.id==='group'||t.id==='measure'){if(t.id==='group')group=+t.value;else measure=t.value;draw();$('#plot>svg')?.classList.add('reveal');return}
 else if(t.id==='sort'){sort=t.value;$('.gallery').outerHTML=gallery(true);$('#sort').focus({preventScroll:true});return}
 else if(t.id==='remember'){remember=t.checked;if(!remember)stopSync();setTheme(document.documentElement.dataset.theme||'light');persist();notify(remember?'Guardado local activado':'Copia local eliminada');return}else return;
 render();$('#'+t.id)?.focus({preventScroll:true});
});
window.addEventListener('hashchange',()=>{filter='all';render();window.scrollTo(0,0)});
window.addEventListener('resize',draw);
render();
