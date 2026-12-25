// Zeichnet die 3D-Figur als Punktraster (WebGL2). Ein einziger Grafikkontext bedient alle Ansichten und Vorschaubilder;
// das Ergebnis wird in gewöhnliche Canvas-Elemente kopiert. Körper: assets/figures (tools/figures/koerper.mjs).
import { V, Q, bulges, loopSeconds, makeRig, poseAt, frameOf, toFrame } from '../engine/pose.js';
import { buildProps, lines, present, shifted } from '../engine/props.js';

const DOT = .0064 * 1.306, GEAR = .0082 * 1.306, FOV = 19.5, TAN = Math.tan(FOV * Math.PI / 360), MAXB = 68, REC = 32;
const HEAD = '#version 300 es\nprecision highp float; precision highp int;';
const VERT = `uniform vec4 uQ[${MAXB}],uT[${MAXB}],uM[3],uBul[15]; uniform int uKind; uniform float uScale; uniform mat4 uV; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in uvec4 aI; layout(location=3) in vec4 aW; layout(location=4) in uvec2 aT; layout(location=5) in uvec2 aJ; layout(location=6) in vec2 aX; layout(location=7) in vec3 aC; layout(location=8) in vec2 aE; layout(location=9) in float aL; vec3 P,N;
vec3 turn(vec4 q, vec3 v){ vec3 t=2.*cross(q.xyz,v); return v+q.w*t+cross(q.xyz,t); }
void skin(){ vec3 p=aP*uScale; if(uKind==0){ vec4 q=vec4(0.); vec3 c=aC*uScale,o=vec3(0.); for(int i=0;i<6;i++){ int k=int(i<4?aI[i]:aJ[i-4]); float w=i<4?aW[i]:aX[i-4]; vec4 s=uQ[k]; q+=w*s; o+=w*(turn(s,c)+uT[k].xyz); } q=normalize(q); int m=int(aT.x)+(aP.x<0.?29:0)-1; if(aT.x>0u) p+=aN*aL*uBul[m/4][m%4]; P=o+turn(q,p-c); N=turn(q,normalize(aN)); } else { vec4 h=vec4(p,1.); P=vec3(dot(uM[0],h),dot(uM[1],h),dot(uM[2],h)); N=normalize(vec3(dot(uM[0].xyz,aN),dot(uM[1].xyz,aN),dot(uM[2].xyz,aN))); } }`;
const PROG = {
  solid: [`${HEAD}\n${VERT}\nvoid main(){ skin(); if(uKind==0) P-=N*.007; gl_Position=uV*vec4(P,1.); }`, `${HEAD}\nuniform vec3 uBg; out vec4 o; void main(){ o=vec4(uBg,1.); }`],
  dot: [`${HEAD}\n${VERT}
uniform vec3 uEye,uInk,uBg,uHot,uKey,uFill; uniform float uSize,uDark; uniform vec4 uAct[8],uA,uE; uniform vec2 uUp; uniform int uN; out vec4 vC; out float vD;
void main(){ float act=0.,sh=0.; if(uKind==2){ float t=float(gl_VertexID)/float(max(1,uN-1)); P=mix(uA.xyz,uE.xyz,t); P.y-=uA.w*4.*t*(1.-t); N=normalize(uEye-P); } else { skin(); if(uKind==0){ act=uAct[int(aT.x)/4][int(aT.x)%4]; if(act>4.){ act=aP.x<0.?act-4.:0.; } else if(act>2.) act=aP.x>0.?act-2.:0.; act*=aE.x; sh=float(aT.y); } }
 vec4 c=uV*vec4(P,1.); float f=dot(N,normalize(uEye-P)), l=.16+.84*(pow(max(0.,dot(N,uKey)),.9)*.75+.25*max(0.,dot(N,uFill))), hot=step(.01,act), s;
 if(uKind==0){ s=mix(.42,1.05,mix(l,1.-l*.8,1.-uDark)); s=mix(s,max(s,.62)+.18,hot*act); s=mix(s,.62,(1.-smoothstep(0.,.35,f))*.8); if(sh>0.&&hot<1.) s*=.72; } else s=uKind==2?.8:mix(.5,.72,l);
 s*=smoothstep(0.,.13,f); if(uKind==0&&aE.y>0.) s*=smoothstep(.45,.8,aP.x>0.?uUp.x:uUp.y); vec3 col=uKind==0?mix(uBg,uInk,sh>0.?.5:mix(.55,1.,uDark>.5?l:1.-l*.7)):mix(uBg,uInk,uKind==2?.7:.46);
 float px=uSize*s/c.w; vD=max(px,1.1); vC=vec4(mix(col,uHot,act),min(1.,px*px/(vD*vD))); gl_Position=f<=0.?vec4(2.,2.,2.,1.):c; gl_PointSize=vD+1.; }`,
  `${HEAD}\nin vec4 vC; in float vD; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*(vD+1.), a=clamp(vD*.5+.5-d,0.,1.)*vC.a; if(a<.01) discard; o=vec4(vC.rgb,a); }`],
  floor: [`${HEAD}\nuniform mat4 uV; uniform vec4 uC; out vec2 vP; void main(){ vec2 q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.; vP=uC.xy+q*uC.z; gl_Position=uV*vec4(vP.x,uC.w,vP.y,1.); }`,
    `${HEAD}\nin vec2 vP; out vec4 o; uniform vec4 uC; uniform vec3 uBg,uInk; void main(){ vec2 g=vP/.1, e=abs(fract(g-.5)-.5)/fwidth(g); o=vec4(mix(uBg,uInk,(1.-smoothstep(.9,1.7,length(e)*.75))*(1.-smoothstep(.55,1.,length(vP-uC.xy)/uC.z))*.2),1.); }`],
};
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const look = (e, z, x, y) => new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
const persp = (a, n, f) => new Float32Array([1 / (TAN * a), 0, 0, 0, 0, 1 / TAN, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
const put = (B, at, q, o) => { const x = Q.rot(q, [1, 0, 0]), y = Q.rot(q, [0, 1, 0]), z = Q.rot(q, [0, 0, 1]); for (let r = 0; r < 3; r++) { B[at + r * 4] = x[r]; B[at + r * 4 + 1] = y[r]; B[at + r * 4 + 2] = z[r]; B[at + r * 4 + 3] = o[r]; } };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/** meta, bin: assets/figures/koerper.json und koerper.bin */
export { loopSeconds };
export function createStage(meta, bin) {
  const canvas = document.createElement('canvas'), rig = makeRig(meta.bones), gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 fehlt');
  const P = {}, uq = new Float32Array(MAXB * 4), ut = new Float32Array(MAXB * 4), bul = new Float32Array(60), one = new Float32Array(12), geo = new Map();
  for (const [n, src] of Object.entries(PROG)) {
    const p = gl.createProgram(); src.forEach((s, i) => { const x = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map(x => gl.getShaderInfoLog(x)).join('\n')); const u = {}; P[n] = { p, u: k => (u[k] ??= gl.getUniformLocation(p, k)) };
  }
  const attr = (l, n, t, norm, st, o, int) => { gl.enableVertexAttribArray(l); if (int) gl.vertexAttribIPointer(l, n, t, st, o); else gl.vertexAttribPointer(l, n, t, norm, st, o); };
  const vao = (data, idx, setup) => { const a = gl.createVertexArray(), bufs = []; gl.bindVertexArray(a); const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); setup(); if (idx) { const e = gl.createBuffer(); bufs.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); } gl.bindVertexArray(null); return { a, free: () => { gl.deleteVertexArray(a); bufs.forEach(x => gl.deleteBuffer(x)); } }; };
  const skinned = () => { const U = gl.UNSIGNED_BYTE; attr(0, 3, gl.SHORT, false, REC, 0); attr(4, 2, U, false, REC, 6, true); attr(1, 3, gl.BYTE, true, REC, 8); attr(2, 4, U, false, REC, 12, true); attr(5, 2, U, false, REC, 16, true); attr(3, 4, U, true, REC, 18); attr(6, 2, U, true, REC, 22); attr(7, 3, gl.SHORT, false, REC, 24); attr(8, 2, U, true, REC, 30); attr(9, 1, U, true, REC, 11); };
  const rigid = () => { attr(0, 3, gl.FLOAT, false, 24, 0); attr(1, 3, gl.FLOAT, false, 24, 12); }, empty = gl.createVertexArray();
  const dots = vao(new Uint8Array(bin, 0, meta.dots * REC), null, skinned), mesh = vao(new Uint8Array(bin, meta.dots * REC, meta.mesh * REC), new Uint16Array(bin.slice((meta.dots + meta.mesh) * REC)), skinned);
  const gear = m => { let g = geo.get(m); if (g) { geo.delete(m); geo.set(m, g); return g; } g = buildProps(m.props).map(x => ({ f: x.f, on: x.on, path: x.path, spin: x.spin, n: x.i.length, k: x.p.length / 6, s: vao(new Float32Array(x.v), new Uint32Array(x.i), rigid), d: vao(x.p, null, rigid) })); geo.set(m, g); if (geo.size > 8) { const [k, old] = geo.entries().next().value; geo.delete(k); old.forEach(x => { x.s.free(); x.d.free(); }); } return g; };
  gl.vertexAttribI4ui(2, 0, 0, 0, 0); gl.vertexAttribI4ui(4, 0, 0, 0, 0); gl.vertexAttribI4ui(5, 0, 0, 0, 0); // Geräte haben keine Knochen, die Eingänge brauchen trotzdem ganze Zahlen
  const act = new Float32Array(32);
  return {
    canvas, rig, get lost() { return gl.isContextLost(); },
    /** Zeichnet Bewegung m zur Zeit t. view: { yaw, el, zoom, bare (ohne Boden), gain (Punktgrösse) }, theme: { dark, bg, ink, hot }. Rückgabe: Haltung und Projektion auf die Bildfläche. */
    draw(m, t, view, theme, w, h = w) {
      if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); }
      const pose = m.keys ? poseAt(rig, m, t) : m, a = w / h, [, , cx, cy, cz, r] = m.cam, y = view.yaw * Math.PI / 180, e = view.el * Math.PI / 180, z = [Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)], x = [Math.cos(y), 0, -Math.sin(y)], up = V.cross(z, x);
      const dist = r / Math.sin(FOV * Math.PI / 360) / (view.zoom || 1) / Math.min(1, a), at = [cx, cy, cz], eye = V.add(at, V.mul(z, dist)), uV = mul(persp(a, .3, dist + 12), look(eye, z, x, up));
      const key = V.norm(V.add([0, .95, 0], V.add(V.mul(x, .42), V.mul([z[0], 0, z[2]], .42)))), fill = V.norm(V.add([0, .15, 0], V.add(V.mul(x, -.6), V.mul(z, .75))));
      meta.bones.forEach((b, i) => { uq.set(pose.R[i], i * 4); ut.set(V.sub(pose.T[i], Q.rot(pose.R[i], b.h)), i * 4); });
      const bu = bulges(pose); ['L', 'R'].forEach((s, k) => meta.muscles.forEach((n, i) => { bul[i + k * 29] = (bu[s][n] || 0) * (1 + .5 * Math.min(1, (m.muscles?.[n] || 0) % 2)); }));
      act.fill(0); for (const [n, v] of Object.entries(m.muscles || {})) act[meta.muscles.indexOf(n) + 1] = v; act[0] = 0;
      const loop = m.keys ? loopSeconds(m) : 0, here = s => present(s, t, loop), G = gear(m).filter(here), fr = {}, frame = f => (fr[f] ??= frameOf(rig, pose, f)), bg = rgb(theme.bg), ink = rgb(theme.ink);
      const use = p => { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uV'), false, uV); gl.uniform3fv(p.u('uBg'), bg); gl.uniform4fv(p.u('uQ'), uq); gl.uniform4fv(p.u('uT'), ut); gl.uniform4fv(p.u('uBul'), bul); };
      const parts = (p, body, prop) => { gl.uniform1i(p.u('uKind'), 0); gl.uniform1f(p.u('uScale'), 1 / 16000); body(); gl.uniform1i(p.u('uKind'), 1); gl.uniform1f(p.u('uScale'), 1); for (const g of G) { const f = shifted(frame(g.f), g, t, loop); put(one, 0, f.q, f.o); gl.uniform4fv(p.u('uM'), one); prop(g); } };
      gl.viewport(0, canvas.height - h, w, h); gl.scissor(0, canvas.height - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!view.bare) { gl.useProgram(P.floor.p); gl.uniformMatrix4fv(P.floor.u('uV'), false, uV); gl.uniform4f(P.floor.u('uC'), cx, cz, r * 1.35, 0); gl.uniform3fv(P.floor.u('uBg'), bg); gl.uniform3fv(P.floor.u('uInk'), ink); gl.bindVertexArray(empty); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); }
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 6); use(P.solid);
      parts(P.solid, () => { gl.bindVertexArray(mesh.a); gl.drawElements(gl.TRIANGLES, meta.idx, gl.UNSIGNED_SHORT, 0); }, g => { gl.bindVertexArray(g.s.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); }); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const p = P.dot, px = h / 2 / TAN; use(p);
      gl.uniform3fv(p.u('uEye'), eye); gl.uniform3fv(p.u('uInk'), ink); gl.uniform3fv(p.u('uHot'), rgb(theme.hot)); gl.uniform3fv(p.u('uKey'), key); gl.uniform3fv(p.u('uFill'), fill); gl.uniform1f(p.u('uDark'), theme.dark ? 1 : 0); gl.uniform4fv(p.u('uAct'), act); gl.uniform2f(p.u('uUp'), ...['L', 'R'].map(s => { const j = pose.J[s]; return 1 - Math.acos(Math.max(-1, Math.min(1, V.dot(V.norm(V.sub(j.hip, j.shoulder)), V.norm(V.sub(j.elbow, j.shoulder)))))) / Math.PI; }).map(x => 1 - x)); gl.uniform1f(p.u('uSize'), px * DOT * (view.gain || 1));
      parts(p, () => { gl.bindVertexArray(dots.a); gl.drawArrays(gl.POINTS, 0, meta.dots); gl.uniform1f(p.u('uSize'), px * GEAR * (view.gain || 1)); }, g => { gl.bindVertexArray(g.d.a); gl.drawArrays(gl.POINTS, 0, g.k); });
      gl.uniform1i(p.u('uKind'), 2); gl.uniform1f(p.u('uSize'), px * .011); gl.bindVertexArray(empty);
      for (const l of lines(m.props).filter(here)) { const A = toFrame(frame(l.a[0]), l.a.slice(1)), E = toFrame(shifted(frame(l.b[0]), l, t, loop), l.b.slice(1)), n = Math.max(2, Math.round(V.len(V.sub(A, E)) / .016)); gl.uniform1f(p.u('uSize'), px * .011 * (l.w || 1)); gl.uniform4f(p.u('uA'), ...A, l.sag || 0); gl.uniform4f(p.u('uE'), ...E, 0); gl.uniform1i(p.u('uN'), n); gl.drawArrays(gl.POINTS, 0, n); }
      gl.depthMask(true); return pose;
    },
    /** Zuletzt gezeichnetes Bild in ein gewöhnliches Canvas kopieren */
    copy(target, w, h = w) { if (target.width !== w || target.height !== h) { target.width = w; target.height = h; } target.getContext('2d').drawImage(canvas, 0, 0, w, h, 0, 0, w, h); },
  };
}
