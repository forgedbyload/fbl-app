// Figur als Distanzfeld: Kegelstümpfe, weich verschmolzen. Kein Fremdmodell, keine Texturen.
export const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec3 uEye, uAt; uniform float uHalf;
uniform vec3 S[2], E[2], W[2], G[2], H[2], K[2], A[2], T[2]; // Schulter Ellbogen Handgelenk Griff Hüfte Knie Knöchel Zehen
uniform vec3 uPel, uWaist, uChest, uUp, uFwd, uUpLow, uNeck, uHead, uHeadUp, uHeadFwd;
uniform vec3 uDb[2], uDbAx[2]; uniform int uDbN; uniform vec4 uBench; uniform float uBar; uniform vec3 uDiscC; uniform vec2 uDiscR;
out vec4 o;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2;float k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
// Glied mit weichem Dickenverlauf: r1 am Anfang, r2 am Ende, Muskelbauch b an Stelle m
float limb(vec3 p,vec3 a,vec3 c,float r1,float r2,float b,float m){vec3 v=c-a;float h=clamp(dot(p-a,v)/dot(v,v),0.,1.);float x=h<m?h/m:(1.-h)/(1.-m);x=x*x*(3.-2.*x);return length(p-a-v*h)-(mix(r1,r2,h*h*(3.-2.*h))+b*x);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,vec3 c,vec3 ax,float h,float r,float rd){vec3 d=p-c;float y=dot(d,ax);float x=length(d-ax*y);vec2 q=vec2(x-r+rd,abs(y)-h+rd);return min(max(q.x,q.y),0.)+length(max(q,0.))-rd;}
vec3 loc(vec3 p,vec3 c,vec3 u,vec3 f){vec3 d=p-c;return vec3(dot(d,cross(u,f)),dot(d,u),dot(d,f));}
float body(vec3 p){
 vec3 q=loc(p,uChest-uUp*.13,uUp,uFwd); q.x=abs(q.x);
 float d=ell(q-vec3(0,.0,-.004),vec3(.158,.20,.108));                          // Brustkorb
 d=smin(d,ell(q-vec3(.07,.05,.05),vec3(.10,.07,.058)),.07);                    // Brust
 d=smin(d,ell(q-vec3(.08,.02,-.05),vec3(.10,.15,.06)),.08);                    // Rücken
 vec3 g=loc(p,uPel,uUpLow,uFwd); g.x=abs(g.x);
 vec3 w=loc(p,uWaist,normalize(uUpLow+uUp),uFwd);
 d=smin(d,ell(w-vec3(0,-.02,.004),vec3(.125,.20,.092)),.10);                   // Taille
 d=smin(d,ell(g-vec3(0,.015,-.004),vec3(.145,.13,.105)),.10);                  // Becken
 d=smin(d,ell(g-vec3(.065,-.035,-.04),vec3(.082,.09,.08)),.06);                // Gesäss
 d=smin(d,cone(p,uChest+uUp*.0,uHead-uHeadUp*.07-uHeadFwd*.012,.052,.047),.06); // Hals
 d=smin(d,cone(p,uChest+uUp*.045,S[0]-uUp*.012,.044,.044),.07); d=smin(d,cone(p,uChest+uUp*.045,S[1]-uUp*.012,.044,.044),.07);
 vec3 h=loc(p,uHead+uHeadUp*.012,uHeadUp,uHeadFwd);
 float hd=smin(ell(h-vec3(0,.02,-.006),vec3(.074,.092,.09)),ell(h-vec3(0,-.045,.02),vec3(.05,.066,.056)),.08);
 d=smin(d,hd,.02);
 for(int i=0;i<2;i++){
  vec3 u=E[i]-S[i],fa=W[i]-E[i];
  float a=limb(p,S[i],E[i],.054,.040,.009,.45);
  a=smin(a,length(p-S[i]-normalize(u)*.04)-.057,.05);
  float f=limb(p,E[i],W[i],.040,.027,.009,.28);
  float ha=smin(cone(p,W[i],G[i],.026,.036),length(p-G[i])-.040,.03);
  a=smin(a,smin(f,ha,.035),.018);
  d=smin(d,a,mix(.085,.005,smoothstep(.05,.2,length(p-S[i]))));
  vec3 th=K[i]-H[i],sh=A[i]-K[i];
  float l=limb(p,H[i],K[i],.087,.054,.009,.4);
  float c=limb(p,K[i],A[i],.053,.033,.014,.30);
  l=smin(l,c,.022);
  vec3 td=normalize(T[i]-A[i]),sn=normalize(sh),sole=normalize(sh-td*dot(sh,td));
  vec3 heel=A[i]-td*.05+sole*.035,ball=T[i]-td*.045+sole*.016;
  float ft=smin(cone(p,heel,ball,.034,.030),cone(p,A[i]+sole*.005,mix(heel,ball,.62),.033,.032),.05);
  l=smin(l,ft,.04);
  d=smin(d,l,mix(.09,.006,smoothstep(.1,.27,length(p-H[i]))));
 }
 return d;}
float dumb(vec3 p,vec3 c,vec3 ax){float d=cyl(p,c,ax,.075,.014,.004);d=min(d,cyl(p,c+ax*.105,ax,.038,.06,.012));return min(d,cyl(p,c-ax*.105,ax,.038,.06,.012));}
float gear(vec3 p){float d=1e3;
 for(int i=0;i<uDbN;i++)d=min(d,dumb(p,uDb[i],uDbAx[i]));
 if(uBench.w>0.){float cz=(uBench.x+uBench.y)*.5,hz=(uBench.y-uBench.x)*.5;vec3 q=p-vec3(0,uBench.z,cz);
  d=min(d,box(q+vec3(0,.04,0),vec3(uBench.w,.04,hz),.03));
  d=min(d,box(vec3(q.x,q.y+.24,abs(q.z)-hz+.1),vec3(.022,.18,.022),.008)); d=min(d,box(vec3(q.x,q.y+uBench.z-.02,abs(q.z)-hz+.1),vec3(uBench.w*.95,.02,.024),.01));}
 if(uBar>0.)d=min(d,cyl(p,vec3(0,uBar,.02),vec3(1,0,0),.62,.017,.006));
 return d;}
vec2 map(vec3 p){float b=body(p),g=gear(p);return b<g?vec2(b,0):vec2(g,1);}
vec3 nrm(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float shadow(vec3 p,vec3 l,float k){float r=1.,t=.02;for(int i=0;i<36;i++){float h=map(p+l*t).x;r=min(r,k*h/t);t+=clamp(h,.012,.12);if(r<.01||t>2.4)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<6;i++){float h=.024*float(i);a+=(h-map(p+n*h).x)*s;s*=.75;}return clamp(1.-3.2*a,0.,1.);}
void main(){
 vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y; vec3 f=normalize(uAt-uEye),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
 vec3 rd=f, ro=uEye+(uv.x*r+uv.y*u)*uHalf; // orthografisch: gleiche Grösse in jeder Übung vergleichbar
 float t=0.;vec2 m;bool hit=false;for(int i=0;i<140;i++){m=map(ro+rd*t);if(m.x<.0006){hit=true;break;}t+=m.x*.85;if(t>9.)break;}
 float tf=(-ro.y)/rd.y; vec3 key=normalize(r*-.55+vec3(0,1.05,0)-f*.75);
 if(hit&&(tf<0.||t<tf+.01)){vec3 p=ro+rd*t,n=nrm(p);float a=ao(p,n);float sh=shadow(p+n*.004,key,9.);
  float df=max(dot(n,key),0.)*sh, sky=.5+.5*n.y, rim=pow(1.-max(dot(n,-rd),0.),3.);
  float alb=m.y<.5?.56:.13; float fill=max(dot(n,normalize(r+vec3(0,.2,0)-f*.3)),0.); float v=alb*((.10+.22*sky+.10*fill)*mix(.3,1.,a)+.95*df)+(m.y<.5?-.05*rim:.10*rim);
  if(m.y>.5)v+=.18*pow(max(dot(reflect(rd,n),key),0.),18.)*sh;
  v=1.-exp(-v*1.55); v=pow(v,1./1.9); o=vec4(vec3(v),1.);return;}
 if(tf>0.){vec3 p=ro+rd*tf;vec2 q=(p.xz-uDiscC.xz)/uDiscR;float e=length(q);float disc=smoothstep(1.,.96,e);
  if(e<1.05){float s=shadow(p+vec3(0,.004,0),normalize(vec3(-.12,1,.1)),5.),c=clamp(map(p).x/.16,0.,1.);float dark=1.-mix(.35,1.,s)*mix(.55,1.,c);
   float al=.16*disc; float sa=dark*.62*disc; float A=sa+al*(1.-sa); vec3 col=vec3(.5)*al*(1.-sa)/max(A,1e-4); o=vec4(col,A);return;}}
 o=vec4(0);}`;
