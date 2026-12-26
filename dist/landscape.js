/**
 * Genera la ilustración de columnas con puntos sobre un canvas local.
 * Una semilla fija mantiene estable el patrón visual. Devuelve una imagen decorativa en una URL de datos.
 */
function colonnade(){
 const canvas=document.createElement('canvas');
 canvas.width=640;canvas.height=760;
 const ctx=canvas.getContext('2d');
 let seed=79;
 // Generador determinista para distribuir puntos sin cambiar la imagen en cada render.
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 /**
  * Pinta un punto con probabilidad, transparencia y pequeñas variaciones para dar textura.
  */
 function point(x,y,p=1){
  if(rand()>p)return;
  ctx.fillStyle='rgba(255,255,255,'+(.26+rand()*.72)+')';
  const r=rand()*1.3+.7;
  ctx.fillRect(x+rand()*.9,y+rand()*.9,r,r);
 }
 /**
  * Traza una columna a partir de líneas, anillos y puntos distribuidos en fuste, capitel y base.
  */
 function pillar(cx,top,bottom,w){
  const line=(a,b,c,d,density=.9)=>{
   const n=Math.hypot(c-a,d-b)/3;
   for(let j=0;j<=n;j++)point(cx+w*(a+(c-a)*j/n),top+(b+(d-b)*j/n)*w,density);
  };
  const foot=(bottom-top)/w;
  const ring=(y,r,d=1)=>line(-r,y,r,y,d);
  for(let i=0;i<=16;i++){
   const u=Math.cos(Math.PI*i/16),light=.26+.56*(1-u)/2;
   line(44*u,94,54*u,foot-74,light);
   line(44*u-2,95,54*u-2,foot-74,light*.39);
  }
  for(let j=0;j<4400;j++){
   const a=rand(),b=rand();
   point(cx+(a*2-1)*w*(44+10*b),top+w*(94+b*(foot-168)),.2*(1-a)**2);
  }
  for(let j=0;j<1200;j++)point(cx+(rand()-.5)*148*w,top+rand()*75*w,.42);
  for(const sign of [-1,1]){
   line(46*sign,70,76*sign,18);
   for(let j=0;j<160;j++){
    const t=j/11,r=21-j/9;
    point(cx+sign*(60+Math.cos(t)*r)*w,top+(39+Math.sin(t)*r)*w,.8);
   }
   for(let k=0;k<5;k++)line(sign*(k*10),70,sign*(k*11+8),34,.73);
  }
  for(const [y,r] of [[0,86],[4,86],[10,82],[18,79],[22,78],[66,51],[72,51],[77,47],[84,52],[88,51],[93,47]])ring(y,r);
  for(const [y,r] of [[74,55],[70,59],[66,59],[61,56],[57,63],[53,64],[44,70],[39,72],[32,81],[27,81],[21,86],[10,96],[5,100]])ring(foot-y,r);
  for(let j=0;j<1350;j++){
   const y=rand()*70;
   point(cx+(rand()-.5)*(185-y)*w,bottom-y*w,.4);
  }
 }
 pillar(107,-26,754,1.08);pillar(322,104,751,.9);pillar(546,-26,754,1.08);
 return `<img class="ruins" alt="" src="${canvas.toDataURL()}">`;
}
const landscape=colonnade();
