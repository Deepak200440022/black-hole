// All shaders. Lengths are in Schwarzschild radii (rs = 1), so the horizon is at r = 1, the photon sphere at
// 1.5 and the innermost stable orbit at 3.
export const vertex=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;

export const trace=`#version 300 es
precision highp float;precision highp sampler3D;
uniform vec2 size,jitter;uniform vec3 eye;uniform mat3 look;uniform float zoom,time,seed;uniform int steps;uniform sampler3D noise;uniform sampler2D stream;uniform float fed;
out vec4 color;
const float IN=3.,OUT=13.;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// Colour of a glowing body, linear RGB, normalised to its brightness (fit to the Planckian locus).
vec3 heat(float K){
 float t=K/1000.;vec3 c;
 c.r=t<=6.6?1.:1.2929*pow(t*10.-60.,-.1332);
 c.g=t<=6.6?clamp(.3901*log(t*10.)-.6318,0.,1.):1.1299*pow(t*10.-60.,-.0755);
 c.b=t>=6.6?1.:t<=1.9?0.:clamp(.5432*log(t*10.-10.)-1.1963,0.,1.);
 return pow(c,vec3(2.2));}
// Sky: stars with real colour temperatures and a dusty galactic band.
vec3 stars(vec3 d,float scale,float rare,float gain){
 vec3 c=vec3(0.),q=d*scale,id=floor(q);
 vec3 h=hash3(id+7.);if(h.x>rare)return c;
 vec3 s=id+.2+.6*hash3(id+19.),e=normalize(s);float a=length(cross(d,e))*scale;
 float m=pow(h.y,9.)*40.+.25;return heat(mix(3200.,11000.,h.z*h.z))*m*gain*exp(-a*a*260.);}
vec3 sky(vec3 d){
 vec3 c=stars(d,60.,.045,1.1)+stars(d,130.,.05,.45)+stars(d,260.,.09,.2);
 vec3 n=normalize(vec3(.35,.82,-.45));float b=dot(d,n);
 float w=texture(noise,d*.9).r,v=texture(noise,d*2.3+.4).r,u=texture(noise,d*5.7).r;
 float band=exp(-b*b*(16.+14.*w)),core=exp(-3.*(1.-dot(d,normalize(vec3(-.8,.1,-.45)))));
 float dust=smoothstep(.38,.72,w*.5+v*.32+u*.18+.12*exp(-b*b*160.));
 c+=vec3(1.,.83,.66)*band*(.018+.075*core)*(1.-.88*dust)*(.5+u);
 return c;}
// Gas in the disk at p. Returns brightness and opacity per unit length. The pattern shears with the orbits; two
// copies are faded into each other so it never winds up.
vec2 gas(vec3 p,float r,float time){
 float H=.035*r*sqrt(max(0.,1.-sqrt(IN/r)))+.018,z=p.y/H;if(abs(z)>2.6)return vec2(0.);
 float a=atan(p.z,p.x),w=sqrt(.5/(r*r*r)),n=0.;
 const float T=60.;
 for(int i=0;i<2;i++){
  float t=fract(time/T+float(i)*.5),k=1.-abs(2.*t-1.),o=floor(time/T+float(i)*.5)*.37+float(i)*.31,b=a+w*t*T-w*0.;
  vec2 c=vec2(cos(b),sin(b));
  // Long arcs: noise is stretched along the orbit.
  float f=texture(noise,vec3(c*.3,r*.6+o)).r*.5+texture(noise,vec3(c*.62+o,r*1.9)).g*.3+texture(noise,vec3(c*1.25,r*5.2+z*.08+o)).b*.2;
  n+=k*f;}
 float d=smoothstep(.36,.74,n);d=.03+d*d*1.9;
 // Flares: hot clumps carried round at orbital speed, drawn out along their path.
 for(int i=0;i<5;i++){float q=float(i),R=3.5+q*.95,A=mod(a+sqrt(.5/(R*R*R))*time+q*2.4,6.28318)-3.14159,l=A*R,o=r-R;d+=(1.7-.2*q)*(.6+.4*sin(time*.11+q*1.9))*exp(-o*o*9.-(l>0.?l*l*.22:l*l*3.));}
 float edge=smoothstep(IN,IN+.35,r)*smoothstep(OUT,OUT-6.,r);
 return vec2(d,d)*edge*exp(-z*z*1.1);}
void main(){
 vec2 uv=(2.*(gl_FragCoord.xy+jitter)-size)/size.y;vec3 n=normalize(look*vec3(uv,-zoom));
 float R=length(eye),f0=sqrt(max(1e-4,1.-1./R));vec3 er=eye/R;
 // A hovering observer sees local angles; turn them into the light path's coordinate direction.
 float c0=dot(n,er);vec3 v=normalize(er*c0*f0+(n-er*c0)),p=eye;
 float Lb=dot(cross(eye,-n),vec3(0.,1.,0.))/f0,h2=dot(cross(p,v),cross(p,v));
 vec3 sum=vec3(0.);float pass=1.,far=0.;bool fell=false;
 float r=R,start=hash(gl_FragCoord.xy+seed*61.);
 // Skip empty space far from the hole.
 for(int i=0;i<420;i++){
  if(i>=steps)break;
  float dt=clamp(.13*(r-.75),.012,1.6);
  // Take short steps through the thin disk so no layer is missed.
  if(r<OUT+1.&&r>(fed>0.?1.:IN-1.)){float H=.09*r;dt=min(dt,max(.022*r,(abs(p.y)-H)*.8/max(.08,abs(v.y))));}
  if(i==0)dt*=.3+.7*start;
  vec3 a=-1.5*h2*p/pow(r,5.);vec3 m=p+v*dt*.5;float rm=length(m);vec3 am=-1.5*h2*m/pow(rm,5.);
  vec3 q=p+v*dt+a*dt*dt*.5;v+=am*dt;p=q;r=length(p);far+=dt;
  if(r<1.005){fell=true;break;}
  if(r>IN&&r<OUT&&abs(p.y)<.5){
   vec2 g=gas(p,length(p.xz),time-far);
   if(g.x>.0005){
    float w=sqrt(.5/(r*r*r)),shift=sqrt(1.-1.5/r)/(1.-w*Lb)/f0;
    // Thin-disk temperature profile, hottest just outside the inner edge.
    float K=7600.*pow(IN/r,.75)*pow(max(0.,1.-sqrt(IN/(r+.42))),.25)*1.4;
    float T=K*shift,power=.5*pow(K/6200.,4.)*pow(shift,4.);
    float o=1.-exp(-g.y*dt*11.);
    sum+=pass*o*heat(clamp(T,900.,30000.))*power*1.9*(.35+g.x)*2.1;pass*=1.-o*.93;if(pass<.01)break;}}
  // Matter thrown in by the visitor, on its own orbits.
  if(fed>0.&&r>1.02&&r<15.&&abs(p.y)<1.){vec2 s=texture(stream,p.xz/30.+.5).rg;
   if(s.x>.002){float H=.03*r+.03,q=s.x*exp(-p.y*p.y/(H*H)),o=1.-exp(-q*dt*5.),w=sqrt(.5/(r*r*r)),shift=clamp(sqrt(max(.02,1.-1.5/max(r,1.52)))/(1.-w*Lb)/f0,.05,2.2);
    float K=mix(4200.,11500.,clamp(s.y/max(s.x,.01),0.,1.))*shift;sum+=pass*o*heat(clamp(K,900.,30000.))*(1.2+2.4*min(s.x,3.))*pow(shift,3.);pass*=1.-o*.8;}}
  // Faint jets along the axis: fast outflow, brighter on the side that points at us.
  float ay=abs(p.y);if(ay>1.2&&ay<30.){float rho=length(p.xz)/(.22+.075*ay);if(rho<2.6){float k=texture(noise,vec3(p.xz*.16/(.3+.08*ay),ay*.055-(time-far)*.03)).g,b=1./(1.-.8*sign(p.y)*dot(-normalize(v),vec3(0.,1.,0.)));sum+=pass*vec3(.42,.6,1.)*exp(-rho*rho*1.5)*smoothstep(.36,.8,k)*exp(-ay*.11)*smoothstep(1.2,3.,ay)*dt*.16*min(6.,b*b);}}
  if(r>32.&&dot(p,v)>0.)break;}
 if(!fell&&pass>.01){float b=1./f0;sum+=pass*sky(normalize(v))*min(b*b,9.);}
 color=vec4(min(sum,vec3(60.)),1.);}`;

// Blend with earlier frames. History is limited to the range of nearby pixels, so moving gas leaves no trails.
export const blend=`#version 300 es
precision highp float;uniform sampler2D now,before;uniform float keep;out vec4 color;
vec3 T(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 U(vec3 c){return c/max(1e-4,1.-max(c.r,max(c.g,c.b)));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=T(texelFetch(now,p,0).rgb),lo=c,hi=c;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 q=T(texelFetch(now,clamp(p+ivec2(x,y),ivec2(0),textureSize(now,0)-1),0).rgb);lo=min(lo,q);hi=max(hi,q);}
 vec3 w=(hi-lo)*.35+.004,h=clamp(T(texelFetch(before,p,0).rgb),lo-w,hi+w);color=vec4(U(mix(c,h,keep)),1.);}`;

export const down=`#version 300 es
precision highp float;uniform sampler2D t;uniform vec2 px;uniform float first;out vec4 color;
void main(){vec2 u=gl_FragCoord.xy*px;vec2 s=1./vec2(textureSize(t,0));vec3 c=vec3(0.);float W=0.;
 for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec3 q=texture(t,u+(vec2(x,y)-.5)*s).rgb;float w=(x==0||x==1?3.:1.)*(y==0||y==1?3.:1.);if(first>.5)w/=1.+max(q.r,max(q.g,q.b))*.25;c+=q*w;W+=w;}color=vec4(c/W,1.);}`;
export const up=`#version 300 es
precision highp float;uniform sampler2D t,add;uniform vec2 px;uniform float amount;out vec4 color;
void main(){vec2 u=gl_FragCoord.xy*px,s=1./vec2(textureSize(t,0));vec3 c=texture(t,u).rgb*4.;
 for(int i=0;i<4;i++){vec2 a=vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0),b=vec2(i<2?1:-1,i%2==0?1:-1);c+=texture(t,u+a*s).rgb*2.+texture(t,u+b*s).rgb;}color=vec4(texture(add,u).rgb+c/16.*amount,1.);}`;

// Lens glow, film response, slight corner falloff and grain.
export const develop=`#version 300 es
precision highp float;uniform sampler2D t,bloom;uniform vec2 size;uniform float expose,seed;out vec4 color;
vec3 film(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(B*x,0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/size;vec2 q=u-.5;float ca=dot(q,q)*.004;vec3 c=vec3(texture(t,u-q*ca).r,texture(t,u).g,texture(t,u+q*ca).b)+texture(bloom,u).rgb*.06; // Lens: a soft horizontal streak from the brightest gas.
 vec3 flare=vec3(0.);for(int i=-14;i<=14;i++)flare+=max(texture(bloom,u+vec2(float(i)*.02,0.)).rgb-4.,0.)*exp(-abs(float(i))*.2);c+=dot(flare,vec3(.3,.5,.2))*vec3(.8,.9,1.)*.0009;
 c*=expose*(1.-dot(q,q)*.5);c=pow(film(c),vec3(1./2.2));
 float g=fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5;color=vec4(c+g*.016,1.);}`;

// Draws every bit of torn star into a map of the orbital plane, which the light paths then read.
export const dotVertex=`#version 300 es
in vec4 bit;out vec2 what;void main(){what=bit.zw;gl_Position=vec4(bit.xy/15.,0.,1.);gl_PointSize=bit.z>0.?7.:0.;}`;
export const dotFragment=`#version 300 es
precision highp float;in vec2 what;out vec4 color;void main(){vec2 q=gl_PointCoord*2.-1.;float k=exp(-dot(q,q)*3.)*what.x;color=vec4(k,k*what.y,0.,k);}`;
