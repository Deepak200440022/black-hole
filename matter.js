// A star torn apart by tides. Each bit follows the exact orbit equation for falling matter around a black hole that
// does not spin (lengths in horizon radii). Nothing pulls the bits together, so gravity stretches them into a stream.
const M=.5,PER=2600,MAX=4;
export const LIMIT=PER*MAX;
export function createMatter(){
 const s=new Float32Array(LIMIT*5),out=new Float32Array(LIMIT*4);let next=0,alive=0,fallen=0;
 const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random());
 return {
  out,get alive(){return alive},get fallen(){return fallen},
  // Release a star at x,z, slower than a circular orbit so that it swings close to the hole. The default speed
  // makes a grazing pass: part of the star falls in, the rest is flung round into a stream.
  drop(x,z,speed){
   const r=Math.hypot(x,z);speed??=Math.min(.97,.775-.045*(r-8));const v=speed*Math.sqrt(M/Math.max(.4,r-3*M)),R=.17+.012*r;
   for(let i=0;i<PER;i++){const o=(next*PER+i)*5,a=gauss()*R,b=gauss()*R;s[o]=x+a;s[o+1]=z+b;s[o+2]=v*z/r+gauss()*.004;s[o+3]=-v*x/r+gauss()*.004;s[o+4]=230+Math.random()*60}
   next=(next+1)%MAX;
  },
  step(time){
   const n=Math.max(1,Math.ceil(time/.05)),d=time/n;alive=0;
   for(let i=0;i<LIMIT;i++){
    const o=i*5;let life=s[o+4];if(life<=0){out[i*4+2]=0;continue}
    let x=s[o],z=s[o+1],u=s[o+2],w=s[o+3],r=0;
    for(let k=0;k<n;k++){
     r=Math.hypot(x,z);if(r<1.03||r>40)break;
     // Orbits are solved in the matter's own time; convert from the distant clock.
     const t=d*Math.sqrt(Math.max(.02,1-1.5/Math.max(r,1.53))),pull=q=>{const h=x*w-z*u;return -(M/(q*q*q)+3*M*h*h/(q*q*q*q*q))};
     let a=pull(r);u+=a*x*t*.5;w+=a*z*t*.5;x+=u*t;z+=w*t;r=Math.hypot(x,z);a=pull(r);u+=a*x*t*.5;w+=a*z*t*.5;
     // Friction with the disk slowly settles the stream onto round orbits.
     if(r>3){const c=Math.sqrt(M/(r-1.5)),f=.006*t;u+=(c*z/r-u)*f;w+=(-c*x/r-w)*f}
    }
    if(r<1.03){fallen++;life=0}else if(r>40)life=0;else life-=time;
    s[o]=x;s[o+1]=z;s[o+2]=u;s[o+3]=w;s[o+4]=life;if(life>0)alive++;
    const v=u*u+w*w;out[i*4]=x;out[i*4+1]=z;out[i*4+2]=life>0?Math.min(1,life/70)*.24:0;out[i*4+3]=Math.min(1,v*2.1);
   }
  },
 };
}
