import {vertex,trace,blend,down,up,develop,dotVertex,dotFragment} from './shaders.js';
import {createMatter,LIMIT} from './matter.js';
const $=id=>document.getElementById(id),canvas=$('view'),gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});
if(!gl||!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))$('fail').hidden=false;else run();

function program(fragment,vertex_=vertex){
 const p=gl.createProgram();gl.bindAttribLocation(p,0,'bit');for(const [type,src] of [[gl.VERTEX_SHADER,vertex_],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s))}
 gl.linkProgram(p);const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const {name}=gl.getActiveUniform(p,i);u[name]=gl.getUniformLocation(p,name)}return {p,u};
}
// Tiling 3D noise, three octaves apart per channel.
function noiseVolume(n=64){
 const data=new Uint8Array(n*n*n*4);let s=9;const rnd=()=>(s=s*48271%2147483647)/2147483647;
 const layer=m=>{const g=new Float32Array(m*m*m).map(rnd),e=t=>t*t*(3-2*t);return (x,y,z)=>{x*=m/n;y*=m/n;z*=m/n;const X=x|0,Y=y|0,Z=z|0,u=e(x-X),v=e(y-Y),w=e(z-Z),q=(a,b,c)=>g[(X+a)%m+m*((Y+b)%m+m*((Z+c)%m))],l=(a,b,t)=>a+(b-a)*t;return l(l(l(q(0,0,0),q(1,0,0),u),l(q(0,1,0),q(1,1,0),u),v),l(l(q(0,0,1),q(1,0,1),u),l(q(0,1,1),q(1,1,1),u),v),w)}};
 const L=[4,8,16,32].map(layer);let i=0;
 for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const [a,b,c,d]=L.map(f=>f(x,y,z));data[i++]=(a*.5+b*.27+c*.15+d*.08)*255;data[i++]=(b*.55+c*.29+d*.16)*255;data[i++]=(c*.62+d*.38)*255;data[i++]=255}
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,n,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_3D,k,v);return t;
}
function run(){
 const P={trace:program(trace),blend:program(blend),down:program(down),up:program(up),develop:program(develop)},volume=noiseVolume();
 const empty=gl.createVertexArray(),bits=gl.createVertexArray(),store=gl.createBuffer(),dots=program(dotFragment,dotVertex),matter=createMatter();
 gl.bindVertexArray(bits);gl.bindBuffer(gl.ARRAY_BUFFER,store);gl.bufferData(gl.ARRAY_BUFFER,matter.out.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(empty);
 const target=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,w,h}};
 const free=o=>{if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)}};
 // Uniforms by name: numbers, arrays and textures.
 function draw(prog,out,values){
  gl.useProgram(prog.p);gl.bindFramebuffer(gl.FRAMEBUFFER,out?out.f:null);gl.viewport(0,0,out?out.w:canvas.width,out?out.h:canvas.height);let unit=0;
  for(const [k,v] of Object.entries(values)){const l=prog.u[k];if(!l)continue;
   if(v?.t||v===volume){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(v===volume?gl.TEXTURE_3D:gl.TEXTURE_2D,v.t??v);gl.uniform1i(l,unit++)}
   else if(k==='steps')gl.uniform1i(l,v);else if(v.length===9)gl.uniformMatrix3fv(l,false,v);else if(v.length===3)gl.uniform3fv(l,v);else if(v.length===2)gl.uniform2fv(l,v);else gl.uniform1f(l,v)}
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 const stream=target(640,640);let fresh=false;
 function drawMatter(){gl.bindFramebuffer(gl.FRAMEBUFFER,stream.f);gl.viewport(0,0,640,640);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(!matter.alive){fresh=false;return}fresh=true;gl.useProgram(dots.p);gl.bindVertexArray(bits);gl.bindBuffer(gl.ARRAY_BUFFER,store);gl.bufferSubData(gl.ARRAY_BUFFER,0,matter.out);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,LIMIT);gl.disable(gl.BLEND);gl.bindVertexArray(empty)}
 const phone=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let scale=phone?.5:.75,A,B,N,chain=[],frame=0,slow=0,last=0,fixed=null;
 const now={p:0,yaw:0,tilt:0},goal={yaw:0,tilt:0};let drag=null,time=40,moved=99,shown=0;const RATE=4.6;
 function resize(){
  const r=Math.min(devicePixelRatio,1.5);canvas.width=Math.round(innerWidth*r);canvas.height=Math.round(innerHeight*r);const w=Math.max(2,Math.round(canvas.width*scale)),h=Math.max(2,Math.round(canvas.height*scale));
  [A,B,N,...chain].forEach(free);A=target(w,h);B=target(w,h);N=target(w,h);chain=[];for(let i=1;i<=6;i++)chain.push(target(Math.max(2,w>>i),Math.max(2,h>>i)),target(Math.max(2,w>>i),Math.max(2,h>>i)));moved=99;
 }
 // The fall: distance eases from 26 to just above the horizon, while the path swings from edge-on to higher views.
 const mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
 function place(p){
  const r=1.012+25*Math.pow(1-p,1.75),incl=mix(.085,.33,ease(Math.min(1,p*1.7)))*(1-.55*ease(Math.max(0,p*2-1)))+now.tilt,az=p*2.1+now.yaw+.35+(calm?0:time*.0022);
  const lat=Math.max(-1.5,Math.min(1.5,incl)),e=[r*Math.cos(lat)*Math.sin(az),r*Math.sin(lat),r*Math.cos(lat)*Math.cos(az)],z=e.map(v=>v/r),l=Math.hypot(z[2],z[0]),x=[z[2]/l,0,-z[0]/l],y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],k=-.16*(1-p),c=Math.cos(k),s=Math.sin(k);
  const X=x.map((v,i)=>v*c+y[i]*s),Y=y.map((v,i)=>v*c-x[i]*s),narrow=Math.max(1,1.25*innerHeight/innerWidth*.9);
  return {r,eye:e,look:[...X,...Y,...z],zoom:mix(2.05,.95,ease(p))/narrow};
 }
 function text(r){$('fallen').textContent=matter.fallen?`${(matter.fallen/2600).toFixed(2)} stars`:'Nothing yet';$('r').textContent=r>1.02?`${r.toFixed(2)} horizon radii`:'At the horizon';$('clock').textContent=`${(100*Math.sqrt(1-1/r)).toFixed(1)} % of normal`;$('speed').textContent=`${Math.round(299792*Math.sqrt(.5/3)/Math.sqrt(1-1/3)).toLocaleString('en')} km/s at its inner edge`}
 function tick(t){
  const gap=Math.min(100,t-last||16);last=t;const want=fixed??scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight),k=calm?1:1-Math.exp(-gap*.0045);
  const d=Math.abs(want-now.p)+Math.abs(goal.yaw-now.yaw)+Math.abs(goal.tilt-now.tilt);now.p+=(want-now.p)*k;now.yaw+=(goal.yaw-now.yaw)*k;now.tilt+=(goal.tilt-now.tilt)*k;moved=d>.0004?0:moved+1;
  if(!calm)time+=gap*.001*RATE;if(matter.alive||fresh||pending){pending=false;matter.step(gap*.001*RATE);drawMatter()}shown=Math.min(1,shown+gap*.0005);render();
  if(!document.hidden&&frame>20){slow=slow?slow*.95+gap*.05:gap;if(slow>24&&scale>.34){scale=Math.max(.34,scale*.85);slow=0;frame=0;resize()}}
  requestAnimationFrame(tick);
 }
 let pending=false;const halton=(i,b)=>{let f=1,r=0;while(i){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
 function render(){
  frame++;const c=place(now.p),j=frame%32+1;
  draw(P.trace,N,{size:[N.w,N.h],jitter:[halton(j,2)-.5,halton(j,3)-.5],eye:c.eye,look:c.look,zoom:c.zoom,time,seed:frame%64,steps:phone?190:320,noise:volume,stream,fed:matter.alive?1:0});
  draw(P.blend,B,{now:N,before:A,keep:moved>90?0:moved<3?.45:.8});[A,B]=[B,A];
  for(let i=0,src=A;i<6;i++){const o=chain[i*2];draw(P.down,o,{t:src,px:[1/o.w,1/o.h],first:i?0:1});src=o}
  let src=chain[10];for(let i=4;i>=0;i--){const o=chain[i*2+1];draw(P.up,o,{t:src,add:chain[i*2],px:[1/o.w,1/o.h],amount:1});src=o}
  // Fade out in the last moments, when the horizon closes over the whole sky.
  draw(P.develop,null,{t:A,bloom:src,size:[canvas.width,canvas.height],expose:1.05*ease(shown)*(1-ease(Math.max(0,(now.p-.94)/.06))),seed:calm?0:frame%97});text(c.r);
 }
 // Where a point on screen meets the orbital plane, looking along straight lines.
 function aim(x,y){const c=place(now.p),u=(2*x-innerWidth)/innerHeight,v=(innerHeight-2*y)/innerHeight,L=c.look,d=[0,1,2].map(i=>L[i]*u+L[i+3]*v-L[i+6]*c.zoom),t=-c.eye[1]/d[1];let X=c.eye[0]+d[0]*t,Z=c.eye[2]+d[2]*t,r=Math.hypot(X,Z);if(!(t>0)||r>13||!isFinite(r)){const s=u<0?-1:1;X=L[0]*7*s;Z=L[2]*7*s;r=7}if(r<4){X*=4/r;Z*=4/r}return [X,Z]}
 const drop=(x,y)=>{matter.drop(...aim(x,y));pending=true;$('hint').style.opacity=0};
 addEventListener('resize',resize);addEventListener('scroll',()=>{$('hint').style.opacity=scrollY>80?0:1},{passive:true});
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];travel=0;canvas.setPointerCapture(e.pointerId)});let travel=0;canvas.addEventListener('pointerup',e=>{if(drag&&travel<6)drop(e.clientX,e.clientY);drag=null});canvas.addEventListener('pointercancel',()=>{drag=null});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;travel+=Math.abs(e.clientX-drag[0])+Math.abs(e.clientY-drag[1]);goal.yaw-=(e.clientX-drag[0])*.005;goal.tilt=Math.max(-1.4,Math.min(1.4,goal.tilt+(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY]});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('fail').textContent='The graphics card dropped this page. Please reload.';$('fail').hidden=false});
 resize();requestAnimationFrame(tick);
 window.hole={drop,matter,go(p,yaw=0,tilt=0){fixed=p;now.p=p;now.yaw=goal.yaw=yaw;now.tilt=goal.tilt=tilt;moved=99},scale:s=>{scale=s;resize()},info:()=>({scale,slow,w:N.w,h:N.h}),time(n=20){const px=new Float32Array(4),a=[];for(let i=0;i<n;i++){const t=performance.now();render();gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);a.push(performance.now()-t)}a.sort((x,y)=>x-y);return +a[n>>1].toFixed(1)}};
 window.__ready=1;
}
