/* Manequim 3D do site. WebGL 2 puro, sem biblioteca. Só é baixado quando a pessoa abre o 3D.
   Medidas em metros, corpo em pé com os pés em y=0, x para a esquerda do manequim, z para a frente. */
{
const v3 = {
  menos: (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], mais: (a, b, k = 1) => [a[0]+b[0]*k, a[1]+b[1]*k, a[2]+b[2]*k],
  dot: (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cruz: (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]],
  un: a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l] }
};
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* ---------- Malha: uma subdivisão de Catmull-Clark no navegador, para o arquivo ficar pequeno ---------- */
const monta = (M, c) => {
  const q = new Uint16Array(bytes(M.quads).buffer), nf = q.length / 4, n = M.n;
  const pi = new Int16Array(bytes(c.pos).buffer), ao = bytes(c.ao), ro = new Int8Array(bytes(c.roupa).buffer), reg = bytes(c.reg);
  const A = 5, at = new Float32Array(n * A); // x y z luz roupa
  for (let i = 0; i < n; i++) { at[i*A] = pi[i*3]/3e4; at[i*A+1] = pi[i*3+1]/3e4 + 1; at[i*A+2] = pi[i*3+2]/3e4; at[i*A+3] = ao[i]/255; at[i*A+4] = ro[i]/127 }
  const arestas = new Map(), ea = [], eb = [], ef = [], en = [], fe = new Uint32Array(nf * 4);
  for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) {
    const a = q[f*4+k], b = q[f*4+(k+1)%4], ch = a < b ? a * 65536 + b : b * 65536 + a; let e = arestas.get(ch);
    if (e === undefined) { e = ea.length; arestas.set(ch, e); ea.push(a); eb.push(b); ef.push(0, 0); en.push(0) }
    if (en[e] < 2) ef[e*2+en[e]] = f; en[e]++; fe[f*4+k] = e;
  }
  const ne = ea.length, N = n + ne + nf, V = new Float32Array(N * A), oe = n, of = n + ne;
  for (let f = 0; f < nf; f++) for (let j = 0; j < A; j++) V[(of+f)*A+j] = (at[q[f*4]*A+j] + at[q[f*4+1]*A+j] + at[q[f*4+2]*A+j] + at[q[f*4+3]*A+j]) / 4;
  const sf = new Float32Array(n * A), se = new Float32Array(n * A), gf = new Uint8Array(n), ge = new Uint8Array(n), bo = new Uint8Array(n), sb = new Float32Array(n * A);
  for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const i = q[f*4+k]; gf[i]++; for (let j = 0; j < A; j++) sf[i*A+j] += V[(of+f)*A+j] }
  for (let e = 0; e < ne; e++) {
    const a = ea[e], b = eb[e], borda = en[e] < 2;
    for (let j = 0; j < A; j++) {
      const m = (at[a*A+j] + at[b*A+j]) / 2; V[(oe+e)*A+j] = borda ? m : (m * 2 + V[(of+ef[e*2])*A+j] + V[(of+ef[e*2+1])*A+j]) / 4;
      se[a*A+j] += m; se[b*A+j] += m; if (borda) { sb[a*A+j] += m; sb[b*A+j] += m }
    }
    ge[a]++; ge[b]++; if (borda) { bo[a]++; bo[b]++ }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < A; j++) {
    const g = ge[i], p = at[i*A+j];
    V[i*A+j] = bo[i] ? (sb[i*A+j] / bo[i] + p) / 2 : (sf[i*A+j] / gf[i] + 2 * se[i*A+j] / g + (g - 3) * p) / g;
  }
  // triângulos em ordem de região: cada região vira um trecho contínuo
  const ordem = [...Array(nf).keys()].sort((a, b) => reg[a] - reg[b]), T = new Uint32Array(nf * 24), RT = new Uint8Array(nf * 8), trecho = {};
  let t = 0;
  for (const f of ordem) {
    const r = reg[f]; (trecho[r] ??= [t, 0])[1] += 8;
    for (let k = 0; k < 4; k++) {
      const i = q[f*4+k], e1 = oe + fe[f*4+k], e0 = oe + fe[f*4+(k+3)%4], c = of + f;
      T.set([i, e1, c, i, c, e0], t * 3); RT[t] = RT[t+1] = r; t += 2;
    }
  }
  const P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), luz = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { P[i*3] = V[i*A]; P[i*3+1] = V[i*A+1]; P[i*3+2] = V[i*A+2]; luz[i*2] = V[i*A+3]; luz[i*2+1] = V[i*A+4] }
  for (let i = 0; i < T.length; i += 3) {
    const a = T[i]*3, b = T[i+1]*3, c = T[i+2]*3, ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], wx = P[c]-P[a], wy = P[c+1]-P[a+1], wz = P[c+2]-P[a+2];
    const x = uy*wz-uz*wy, y = uz*wx-ux*wz, z = ux*wy-uy*wx;
    for (const k of [a, b, c]) { Nn[k] += x; Nn[k+1] += y; Nn[k+2] += z }
  }
  for (let i = 0; i < N * 3; i += 3) { const l = Math.hypot(Nn[i], Nn[i+1], Nn[i+2]) || 1; Nn[i] /= l; Nn[i+1] /= l; Nn[i+2] /= l }
  // vizinhança: vértice -> triângulos
  const ini = new Uint32Array(N + 1), lista = new Uint32Array(T.length);
  for (const i of T) ini[i+1]++; for (let i = 0; i < N; i++) ini[i+1] += ini[i];
  const pos = ini.slice(); for (let i = 0; i < T.length; i++) lista[pos[T[i]]++] = i / 3 | 0;
  return {P, N: Nn, luz, T, RT, trecho, ini, lista, anc: c.anc, altura: c.altura, ids: M.ids, d: new Float64Array(N), uv: new Float32Array(N * 2), feito: new Uint8Array(N)};
};

/* ---------- Raio contra a malha ---------- */
const raio = (m, o, d) => {
  const {P, T} = m; let melhor = 1e9, tri = -1;
  for (let i = 0; i < T.length; i += 3) {
    const a = T[i]*3, b = T[i+1]*3, c = T[i+2]*3, ax = P[a], ay = P[a+1], az = P[a+2];
    const e1x = P[b]-ax, e1y = P[b+1]-ay, e1z = P[b+2]-az, e2x = P[c]-ax, e2y = P[c+1]-ay, e2z = P[c+2]-az;
    const hx = d[1]*e2z-d[2]*e2y, hy = d[2]*e2x-d[0]*e2z, hz = d[0]*e2y-d[1]*e2x, det = e1x*hx+e1y*hy+e1z*hz; if (det < 1e-12) continue; // só faces de frente
    const sx = o[0]-ax, sy = o[1]-ay, sz = o[2]-az, u = (sx*hx+sy*hy+sz*hz)/det; if (u < 0 || u > 1) continue;
    const qx = sy*e1z-sz*e1y, qy = sz*e1x-sx*e1z, qz = sx*e1y-sy*e1x, v = (d[0]*qx+d[1]*qy+d[2]*qz)/det; if (v < 0 || u + v > 1) continue;
    const t = (e2x*qx+e2y*qy+e2z*qz)/det; if (t > 0 && t < melhor) { melhor = t; tri = i / 3 }
  }
  return tri < 0 ? null : {tri, p: v3.mais(o, d, melhor)};
};
const perto = (m, p, r) => { // triângulo da região r mais próximo do ponto
  let b = 1e9, tri = -1; const {P, T, RT} = m;
  for (let i = 0; i < RT.length; i++) if (RT[i] === r) {
    const [x, y, z] = [0, 1, 2].map(k => (P[T[i*3]*3+k] + P[T[i*3+1]*3+k] + P[T[i*3+2]*3+k]) / 3 - p[k]), d = x*x+y*y+z*z; if (d < b) { b = d; tri = i }
  }
  return tri;
};

/* ---------- Mapa da pele em volta de um ponto ----------
   Mapa exponencial discreto: anda pela superfície a partir do centro e guarda, para cada vértice,
   a distância em metros na horizontal e na vertical da arte. Assim 12 cm são 12 cm medidos sobre a pele,
   a arte acompanha a curva e nunca aparece do outro lado do braço. */
const mapa = (m, tri, p, cima, alcance, vale) => {
  const {P, N, T, RT, ini, lista, d, uv, feito} = m, V = i => [P[i*3], P[i*3+1], P[i*3+2]], Nv = i => [N[i*3], N[i*3+1], N[i*3+2]];
  let n = [0, 0, 0]; for (let k = 0; k < 3; k++) n = v3.mais(n, Nv(T[tri*3+k])); n = v3.un(n);
  const e2 = v3.un(v3.mais(cima, n, -v3.dot(cima, n))), e1 = v3.cruz(e2, n);
  const giraPara = (q, nq) => { // leva o eixo q do plano do centro para o plano de normal nq
    const c = v3.cruz(n, nq), k = v3.dot(n, nq), x = v3.cruz(c, q); return v3.mais(v3.mais(q, x), v3.cruz(c, x), 1 / (1 + Math.max(k, -.95)));
  };
  const fila = [], tocados = [];
  const poe = (i, a) => { let k = fila.length; fila.push([a, i]); while (k) { const j = (k - 1) >> 1; if (fila[j][0] <= fila[k][0]) break; [fila[j], fila[k]] = [fila[k], fila[j]]; k = j } };
  const tira = () => { const r = fila[0], u = fila.pop(); if (fila.length) { fila[0] = u; let k = 0; for (;;) { let j = 2*k+1; if (j >= fila.length) break; if (j + 1 < fila.length && fila[j+1][0] < fila[j][0]) j++; if (fila[k][0] <= fila[j][0]) break; [fila[j], fila[k]] = [fila[k], fila[j]]; k = j } } return r };
  const solta = (i, a) => { if (!tocados[i]) { tocados[i] = 1; d[i] = 1e9; feito[i] = 0; ordem.push(i) } if (a < d[i]) { d[i] = a; poe(i, a) } }, ordem = [];
  for (let k = 0; k < 3; k++) {
    const i = T[tri*3+k], r = v3.menos(V(i), p), l = Math.hypot(...r), x = v3.dot(r, e1), y = v3.dot(r, e2), h = Math.hypot(x, y) || 1;
    solta(i, l); uv[i*2] = x / h * l; uv[i*2+1] = y / h * l;
  }
  const semente = new Set([T[tri*3], T[tri*3+1], T[tri*3+2]]);
  while (fila.length) {
    const [a, i] = tira(); if (feito[i] || a > d[i]) continue;
    const pi = V(i), nz = []; for (let k = ini[i]; k < ini[i+1]; k++) { const t = lista[k]; for (let j = 0; j < 3; j++) { const v = T[t*3+j]; if (v !== i && !nz.includes(v)) nz.push(v) } }
    if (!semente.has(i)) {
      let sx = 0, sy = 0, sw = 0;
      for (const r of nz) if (tocados[r] && feito[r]) {
        const nr = Nv(r), a1 = giraPara(e1, nr), a2 = giraPara(e2, nr), q = v3.menos(pi, V(r)), l = Math.hypot(...q), x = v3.dot(q, a1), y = v3.dot(q, a2), h = Math.hypot(x, y) || 1, w = 1 / l;
        sx += w * (uv[r*2] + x / h * l); sy += w * (uv[r*2+1] + y / h * l); sw += w;
      }
      uv[i*2] = sx / sw; uv[i*2+1] = sy / sw;
    }
    feito[i] = 1; if (a > alcance || v3.dot(Nv(i), n) < -.35) { feito[i] = 2; continue }
    for (const r of nz) if (!tocados[r] || !feito[r]) { const q = v3.menos(V(r), pi); solta(r, a + Math.hypot(...q)) }
  }
  const tris = [], visto = new Set();
  for (const i of ordem) if (feito[i] === 1) for (let k = ini[i]; k < ini[i+1]; k++) {
    const t = lista[k]; if (visto.has(t)) continue; visto.add(t);
    if (vale(RT[t]) && [0, 1, 2].every(j => tocados[T[t*3+j]] && feito[T[t*3+j]] && m.luz[T[t*3+j]*2+1] < 0)) tris.push(t);
  }
  return {n, e1, e2, p, tris, alcance};
};
const CEL = .004;
const cobre = (m, M) => { // onde há pele livre em volta do centro, numa grade de 4 mm
  const L = Math.ceil(M.alcance / CEL) + 1, W = 2 * L + 1, g = new Uint8Array(W * W), {T, uv} = m;
  for (const t of M.tris) {
    const [a, b, c] = [T[t*3]*2, T[t*3+1]*2, T[t*3+2]*2], x = [uv[a], uv[b], uv[c]].map(v => v / CEL + L), y = [uv[a+1], uv[b+1], uv[c+1]].map(v => v / CEL + L);
    const s = (x[1]-x[0])*(y[2]-y[0]) - (x[2]-x[0])*(y[1]-y[0]); if (Math.abs(s) < 1e-9) continue;
    for (let j = Math.max(0, Math.floor(Math.min(...y))); j <= Math.min(W - 1, Math.ceil(Math.max(...y))); j++) for (let i = Math.max(0, Math.floor(Math.min(...x))); i <= Math.min(W - 1, Math.ceil(Math.max(...x))); i++) {
      const u = ((i-x[0])*(y[2]-y[0]) - (x[2]-x[0])*(j-y[0])) / s, v = ((x[1]-x[0])*(j-y[0]) - (i-x[0])*(y[1]-y[0])) / s; if (u > -.12 && v > -.12 && u + v < 1.12) g[j*W+i] = 1;
    }
  }
  return (x, y) => { const i = Math.round(x / CEL) + L, j = Math.round(y / CEL) + L; return i >= 0 && j >= 0 && i < W && j < W && g[j*W+i] === 1 };
};

/* ---------- Tinta: a arte vira transparência, com os pontos onde há desenho ---------- */
const tinta = (img, cru) => {
  const K = 1024, c = document.createElement('canvas'); c.width = c.height = K; const x = c.getContext('2d', {willReadFrequently: true});
  const w = img.naturalWidth || img.width || 1, h = img.naturalHeight || img.height || 1, e = (K - 8) / Math.max(w, h); if (!cru) { x.fillStyle = '#fff'; x.fillRect(0, 0, K, K) } x.imageSmoothingQuality = 'high'; x.drawImage(img, (K - w*e)/2, (K - h*e)/2, w*e, h*e);
  const I = x.getImageData(0, 0, K, K), D = I.data, R = 40, conta = new Uint32Array(R * R);
  for (let i = 0; i < D.length; i += 4) {
    const min = Math.min(D[i], D[i+1], D[i+2]), a = cru ? D[i+3] / 255 : Math.max(0, Math.min(1, (248 - min) / 236));
    if (cru) for (let k = 0; k < 3; k++) D[i+k] *= a; else for (let k = 0; k < 3; k++) D[i+k] = a > .01 ? Math.max(0, Math.min(255, (D[i+k] - 255 * (1 - a)) / a)) * a : 0; // cor já multiplicada pela transparência
    D[i+3] = a * 255; if (a > .3) { const p = i / 4; conta[(p / K / K * R | 0) * R + (p % K / K * R | 0)]++ }
  }
  const pontos = []; for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) if (conta[j*R+i] > 3) pontos.push([(i + .5) / R - .5, .5 - (j + .5) / R]);
  return {pixels: new Uint8Array(D.buffer), K, pontos, cru: !!cru};
};

const VS = `#version 300 es
precision highp float;in vec3 p;in vec3 n;in vec2 l;in vec2 uv;uniform mat4 M;out vec3 vp,vn;out vec2 vl,vu;invariant gl_Position;
void main(){vp=p;vn=n;vl=l;vu=uv;gl_Position=M*vec4(p,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 vp,vn;in vec2 vl,vu;out vec4 cor;
uniform vec3 olho,dir,cima,pele;uniform float arte,forca,tam,realce,cru;uniform vec2 rot,esp;uniform sampler2D tx;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
 vec3 N=normalize(vn),E=normalize(olho-vp);float ao=vl.x;ao=mix(ao*ao,ao,.35);
 float tec=smoothstep(-.004,.012,vl.y),op=1.;
 vec3 base=lin(pele);base=mix(vec3(dot(base,vec3(.3,.6,.1))),base,.8);base*=1.+.10*(ruido(vp*38.)-.5)+.07*(ruido(vp*240.)-.5);
 base=mix(base,base*vec3(1.06,.86,.82),.35*(1.-ao));
 if(arte>.5){vec2 q=vec2(vu.x*rot.x+vu.y*rot.y,-vu.x*rot.y+vu.y*rot.x)/tam+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  q=.5+(q-.5)*esp;vec4 t=texture(tx,vec2(q.x,1.-q.y),-.6);op=t.a*forca;if(op<.004)discard;vec3 ink=t.rgb/max(t.a,.004);float mx=max(ink.r,max(ink.g,ink.b)),mn=min(ink.r,min(ink.g,ink.b));
  vec3 preto=base*vec3(.028,.032,.042)+vec3(.002,.0025,.0035);
  base=cru>.5?preto+lin(ink)*mix(vec3(.9),base*1.25,.35):mix(lin(ink)*base*1.1,preto,1.-mx*step(.12,mx-mn));}
 base=mix(base,lin(vec3(.23,.23,.24)),tec);
 vec3 L1=normalize(dir*.62+cross(cima,dir)*-.75+cima*.62),L2=normalize(dir*.35+cross(cima,dir)*.95+cima*.05),L3=normalize(-dir*.85+cross(cima,dir)*.7+cima*.55),L4=normalize(-dir*.8-cross(cima,dir)*.9+cima*.2);
 float w=mix(.32,.05,tec);vec3 d1=clamp((vec3(dot(N,L1))+vec3(w*1.15,w*.75,w*.6))/(1.+vec3(w*1.15,w*.75,w*.6)),0.,1.);
 vec3 luz=d1*vec3(1.36,1.32,1.28)*mix(.55,1.,ao)+max(dot(N,L2),0.)*vec3(.34,.38,.46)*ao+(.5+.5*dot(N,cima))*vec3(.30,.31,.34)*ao+vec3(.10)*ao;
 vec3 c=base*luz;
 vec3 H=normalize(L1+E);float ro=mix(26.,8.,tec),fr=.035+.6*pow(1.-max(dot(N,E),0.),5.);
 c+=(1.-tec*.8)*ao*(pow(max(dot(N,H),0.),ro)*.10+pow(max(dot(N,H),0.),110.)*.05+fr*.05);
 float b=pow(1.-max(dot(N,E),0.),2.2);c+=ao*b*(max(dot(N,L3),0.)*vec3(.62,.66,.75)+max(dot(N,L4),0.)*vec3(.30,.32,.36))*mix(vec3(1.),base*3.+.25,.45);
 c=mix(c,c*.72+vec3(.16),realce);
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);cor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*op,op);
}`;
const VS2 = `#version 300 es
precision highp float;in vec3 p;uniform mat4 M;out vec2 q;void main(){q=p.xy;gl_Position=M*vec4(p.x*.62,0.,p.y*.5,1.);}`;
const FS2 = `#version 300 es
precision highp float;in vec2 q;out vec4 cor;void main(){float a=smoothstep(1.,0.,length(q));cor=vec4(vec3(.11)*a*a,0.);}`;

/* Por onde cada arte pode se estender, a partir da região em que foi posta. */
const BRACO = ['ombro','ombrotras','braco','triceps','bracodentro','cotovelo'], ANTE = ['antebraco','antebracotras','pulso','cotovelo'], COXA = ['coxa','coxatras','coxalado','joelho'], PERNA = ['canela','panturrilha','joelho'],
  TRONCO = ['peito','clavicula','costela','barriga','costas','lombar','ombro','ombrotras'], COLO = ['pescoco','pescocolado','nuca','clavicula','peito','costas','ombro','ombrotras'];
const VIZ = {peito: [...TRONCO, 'pescoco'], clavicula: [...TRONCO, 'pescoco', 'pescocolado'], costela: TRONCO, barriga: TRONCO, costas: [...TRONCO, 'nuca'], lombar: TRONCO, ombro: [...BRACO, 'peito', 'clavicula', 'costas'], ombrotras: [...BRACO, 'costas', 'peito', 'clavicula'],
  braco: BRACO, triceps: [...BRACO, ...ANTE], bracodentro: BRACO, cotovelo: [...BRACO, ...ANTE], antebraco: ANTE, antebracotras: ANTE, pulso: [...ANTE, 'mao'], mao: ['mao', 'pulso'], canela: PERNA, panturrilha: PERNA, joelho: [...PERNA, ...COXA], coxa: COXA, coxatras: COXA, coxalado: COXA, pescoco: COLO, pescocolado: COLO, nuca: COLO, pe: ['pe', 'canela']};
/* Ângulo de câmera por região, quando olhar de frente para a pele não é o melhor. [giro, inclinação] em graus, no lado esquerdo. */
const VISTA = {costela: [52, 2], mao: null, ombro: [40, 6], pe: [22, 34], bracodentro: [-8, 2], clavicula: [10, 12], pescocolado: [78, 4], coxalado: [72, 2], ombrotras: [140, 8], triceps: [165, 2], antebracotras: [165, 2], cotovelo: [170, 2]};
const FOV = 26 * Math.PI / 180, RAD = Math.PI / 180;

window.MOTOR3D = (tela, {calmo, aoTocar, aoMover, aoPerder, aoEscolher}) => {
  const gl = tela.getContext('webgl2', {antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance'}); if (!gl) throw Error('sem webgl2');
  const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) } ['p', 'n', 'l', 'uv'].forEach((x, i) => gl.bindAttribLocation(p, i, x)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p };
  const PG = prog(VS, FS), PC = prog(VS2, FS2), U = {}; for (const u of ['M','olho','dir','cima','pele','arte','forca','tam','realce','rot','tx','cru','esp']) U[u] = gl.getUniformLocation(PG, u);
  const UM = gl.getUniformLocation(PC, 'M'), B = {}; for (const b of ['p','n','l','t','ch']) B[b] = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, B.ch); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]), gl.STATIC_DRAW);
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  const corpos = {}; let m = null, qual = '', pele = [.8, .6, .5], cam = {yaw: .35, pit: .03, alvo: [0, .9, 0], alt: 2.05}, casa = null, quadro = 0, anim = 0, morto = false, sobre = -1;
  /* Até três peças. Cada uma guarda o desenho, o ponto na pele e o próprio recorte de malha. A é a que está em edição. */
  const camadas = new Map(); let ordem = [];
  const nova = id => ({id, ap: null, desenho: null, nArte: 0, visivel: true, forca: 1, esp: [1, 1], tex: gl.createTexture(), uv: gl.createBuffer(), ta: gl.createBuffer()});
  const solta = L => { gl.deleteTexture(L.tex); gl.deleteBuffer(L.uv); gl.deleteBuffer(L.ta) };
  let A = nova(0); camadas.set(0, A); ordem = [0];
  const codigo = (r, lado) => { const i = m.ids.indexOf(r); return lado === 'direito' && PAR.has(r) ? i + 64 : i };
  const PAR = {has: r => !['pescoco','peito','barriga','nuca','costas','lombar'].includes(r)}; // regiões com lado esquerdo e direito

  const base = () => {
    const cp = Math.cos(cam.pit), dir = [Math.sin(cam.yaw) * cp, Math.sin(cam.pit), Math.cos(cam.yaw) * cp], larg = tela.clientWidth || 1, alt = tela.clientHeight || 1, asp = larg / alt;
    const dist = cam.alt / 2 / Math.tan(FOV / 2) * Math.max(1, (cam.larg || 0) / (cam.alt * asp)), olho = v3.mais(cam.alvo, dir, dist), dirt = v3.un(v3.cruz([0, 1, 0], dir)), cima = v3.cruz(dir, dirt);
    return {dir, dirt, cima, olho, dist, asp};
  };
  const matriz = b => {
    const f = 1 / Math.tan(FOV / 2), nr = Math.max(.02, b.dist - 1.6), fr = b.dist + 2, e = b.olho, {dirt: r, cima: u, dir: d} = b, t = [-v3.dot(r, e), -v3.dot(u, e), -v3.dot(d, e)], a = f / b.asp, z = (fr + nr) / (nr - fr), w = 2 * fr * nr / (nr - fr);
    return new Float32Array([a*r[0], f*u[0], z*d[0], -d[0], a*r[1], f*u[1], z*d[1], -d[1], a*r[2], f*u[2], z*d[2], -d[2], a*t[0], f*t[1], z*t[2]+w, -t[2]]);
  };
  const pinta = () => {
    quadro = 0; if (morto || !m || gl.isContextLost()) return;
    const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(tela.clientWidth * k), H = Math.round(tela.clientHeight * k); if (!W || !H) return;
    if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H }
    const b = base(), M = matriz(b); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PC); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(UM, false, M); gl.bindBuffer(gl.ARRAY_BUFFER, B.ch); gl.enableVertexAttribArray(0); [1, 2, 3].forEach(i => gl.disableVertexAttribArray(i)); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); if (b.dir[1] > 0) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.useProgram(PG); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND); gl.disableVertexAttribArray(3); [['p', 3], ['n', 3], ['l', 2]].forEach(([n, t], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, B[n]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, t, gl.FLOAT, false, 0, 0) });
    gl.uniformMatrix4fv(U.M, false, M); gl.uniform3fv(U.olho, b.olho); gl.uniform3fv(U.dir, b.dir); gl.uniform3fv(U.cima, b.cima); gl.uniform3fv(U.pele, pele); gl.uniform1f(U.arte, 0); gl.uniform1f(U.realce, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.t); gl.drawElements(gl.TRIANGLES, m.T.length, gl.UNSIGNED_INT, 0);
    if (sobre >= 0 && m.trecho[sobre]) { gl.uniform1f(U.realce, .5); const [a, n] = m.trecho[sobre]; gl.drawElements(gl.TRIANGLES, n * 3, gl.UNSIGNED_INT, a * 12); gl.uniform1f(U.realce, 0) }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.arte, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.tx, 0); gl.enableVertexAttribArray(3);
    for (const i of ordem) { const L = camadas.get(i); if (!L?.visivel || !L.ap || !L.desenho || !L.nArte) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, L.uv); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0); gl.uniform1f(U.forca, .975 * L.forca); gl.uniform1f(U.cru, +L.desenho.cru); gl.uniform2f(U.esp, ...L.esp); gl.uniform1f(U.tam, L.ap.tam); gl.uniform2f(U.rot, Math.cos(L.ap.giro), Math.sin(L.ap.giro));
      gl.bindTexture(gl.TEXTURE_2D, L.tex); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.ta); gl.drawElements(gl.TRIANGLES, L.nArte, gl.UNSIGNED_INT, 0) }
    gl.disable(gl.BLEND);
  };
  const pede = () => { if (!quadro && !morto) quadro = requestAnimationFrame(pinta) };
  const voa = (para, ja) => {
    cancelAnimationFrame(anim); const de = {...cam, alvo: cam.alvo.slice()}, t0 = performance.now(); let dy = (para.yaw - de.yaw) % (2 * Math.PI); if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
    const poe = k => { cam = {yaw: de.yaw + dy * k, pit: de.pit + (para.pit - de.pit) * k, alvo: de.alvo.map((v, i) => v + (para.alvo[i] - v) * k), alt: de.alt + (para.alt - de.alt) * k, larg: (de.larg || 0) + ((para.larg || 0) - (de.larg || 0)) * k}; pede() };
    if (ja || calmo()) return poe(1); const passo = t => { const k = Math.min(1, Math.max(0, (t - t0) / 700)); poe(k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); if (k < 1) anim = requestAnimationFrame(passo) }; anim = requestAnimationFrame(passo);
  };

  /* ---------- Aplicar a arte ---------- */
  const vale = r => { const a = VIZ[ap0.reg], i = r % 64; return r !== 255 && a.includes(m.ids[i]) && (ap0.reg === 'costela' || !PAR.has(m.ids[i]) || !PAR.has(ap0.reg) || ap0.lado === (r >= 64 ? 'direito' : 'esquerdo')) };
  let ap0 = {}; // região em análise
  const calcula = (alvo, alcance) => { ap0 = alvo; return m.dono = mapa(m, alvo.tri, alvo.p, alvo.cima, alcance, vale) };
  const cabe = (cob, tam, giro) => { const c = Math.cos(giro), s = Math.sin(giro); return A.desenho.pontos.every(([a, b]) => { const x = a * A.esp[0], y = b * A.esp[1]; return cob((x * c - y * s) * tam, (x * s + y * c) * tam) }) };
  const sobe = () => { // manda o recorte de pele com a arte para a placa de vídeo
    if (!A.ap || !A.desenho) { A.nArte = 0; return pede() }
    const ap = A.ap; if (m.dono !== ap.M) ap.M = calcula(ap, ap.M.alcance); const M = ap.M, {T, uv} = m, h = ap.tam * .72, l = []; for (const t of M.tris) { const a = T[t*3], b = T[t*3+1], c = T[t*3+2]; if (Math.min(Math.abs(uv[a*2]), Math.abs(uv[b*2]), Math.abs(uv[c*2])) < h && Math.min(Math.abs(uv[a*2+1]), Math.abs(uv[b*2+1]), Math.abs(uv[c*2+1])) < h) l.push(a, b, c) }
    gl.bindBuffer(gl.ARRAY_BUFFER, A.uv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, A.ta); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(l), gl.DYNAMIC_DRAW); A.nArte = l.length; pede();
  };
  const maximo = (a, teto) => { // maior tamanho inteiro, em cm, em que nenhum traço sai da pele livre
    const M = calcula(a, teto * .0075 + .01), cob = cobre(m, M); a.M = M; a.cob = cob; let s = teto; while (s > 2 && !cabe(cob, s / 100, a.giro)) s--; return s;
  };
  const S = {
    corpo: async (k, c) => { if (!corpos[k]) corpos[k] = monta(window.MALHA3D, c); m = corpos[k]; qual = k; for (const L of camadas.values()) { L.ap = null; L.nArte = 0 }
      for (const [n, d] of [['p', m.P], ['n', m.N], ['l', m.luz]]) { gl.bindBuffer(gl.ARRAY_BUFFER, B[n]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW) }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.t); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.T, gl.STATIC_DRAW); pede() },
    tom: c => { pele = c; pede() },
    arte: (img, cru) => { A.desenho = null; const t = tinta(img, cru); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, t.K, t.K, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.pixels); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); A.desenho = t; pede() },
    /* Peças: escolher a que está em edição, ordem de cima, esconder, intensidade e espelho. */
    ativa: id => { if (!camadas.has(id)) camadas.set(id, nova(id)); A = camadas.get(id); if (!ordem.includes(id)) ordem.push(id); pede() },
    pilha: ids => { for (const [i, L] of camadas) if (!ids.includes(i) && L !== A) { solta(L); camadas.delete(i) } ordem = ids.slice(); pede() },
    ajusta: o => { Object.assign(A, o); pede() },
    temArte: () => !!A.desenho,
    /* Põe a arte no centro da região e devolve o maior tamanho que cabe ali. */
    regiao: (r, lado, teto, giro) => {
      const a = m.anc[r]; if (!a || !A.desenho) { A.ap = null; A.nArte = 0; pede(); return 0 }
      const s = lado === 'direito' && PAR.has(r) ? -1 : 1, p = [a[0]*s, a[1], a[2]], tri = perto(m, p, codigo(r, lado)); const {P, T} = m, c = [0, 1, 2].map(k => (P[T[tri*3]*3+k] + P[T[tri*3+1]*3+k] + P[T[tri*3+2]*3+k]) / 3);
      A.ap = {reg: r, lado, tri, p: c, cima: [a[6]*s, a[7], a[8]], giro, tam: .1, teto}; return maximo(A.ap, teto);
    },
    tamanho: cm => { if (A.ap) { A.ap.tam = cm / 100; sobe() } },
    gira: g => { if (!A.ap) return 0; A.ap.giro = g; return maximo(A.ap, A.ap.teto) },
    /* Tenta levar a arte para outro ponto da mesma região. Se algum traço sair da pele livre, fica onde estava. */
    leva: (tri, p) => {
      const ap = A.ap; if (!ap || m.RT[tri] !== codigo(ap.reg, ap.lado)) return false; const n = {...ap, tri, p}, M = calcula(n, ap.tam * .75 + .01), cob = cobre(m, M);
      if (!cabe(cob, ap.tam, ap.giro)) return false; n.M = M; A.ap = n; sobe(); return true;
    },
    empurra: (dx, dy) => { if (!A.ap) return false; const {e1, e2, n, p} = A.ap.M, q = v3.mais(v3.mais(v3.mais(p, e1, dx), e2, dy), n, .04), h = raio(m, q, n.map(v => -v)); return !!h && S.leva(h.tri, h.p) },
    folga: () => A.ap ? maximo(A.ap, A.ap.teto) : 0,
    foca: (r, lado, j, ja) => {
      if (!r) { casa = {yaw: S.costas ? Math.PI : .35, pit: .03, alvo: [0, m.altura * .5, 0], alt: m.altura * 1.13, larg: m.altura * .62}; return voa(casa, ja) }
      const s = lado === 'direito' && PAR.has(r) ? -1 : 1, a = m.anc[r], n = v3.un([a[3], a[4], a[5]]), v = VISTA[r], alt = Math.max(.42, j / 100 * 1.15);
      let yaw = v ? v[0] * RAD : Math.atan2(n[0], n[2]), pit = v ? v[1] * RAD : Math.max(-.1, Math.min(.35, Math.asin(n[1]) * .6)); yaw *= s;
      const lim = (y, h) => Math.max(h * .42, Math.min(m.altura + .06 - h * .42, y)); casa = {yaw, pit, alvo: [a[0]*s*.94, lim(a[1], alt), a[2]*.6], alt, larg: alt * .55}; voa(casa, ja);
    },
    gira360: g => { cancelAnimationFrame(anim); voa({...cam, yaw: cam.yaw + g * RAD}) },
    aproxima: k => voa({...cam, alt: Math.max(.22, Math.min(m.altura * 1.3, cam.alt * k)), larg: (cam.larg || 0) * k}),
    teste: (y, p, a, h) => voa({yaw: y * RAD, pit: p * RAD, alvo: a, alt: h}, true),
    volta: () => casa && voa(casa), pede, get estado() { const ap = A.ap, nArte = A.nArte; return {ativa: A.id, camadas: ordem.map(i => camadas.get(i)).filter(Boolean).map(L => ({id: L.id, visivel: L.visivel, esp: L.esp, forca: L.forca, nArte: L.nArte, p: L.ap?.p, tam: L.ap?.tam, reg: L.ap?.reg})), ap: ap && {reg: ap.reg, lado: ap.lado, tam: ap.tam, giro: ap.giro, p: ap.p}, cam: {...cam}, nArte, corpo: qual} },
    retrato: () => { sobre = -1; pinta(); return tela },
    get malha() { return m }, get peca() { return A.ap },
    fim: () => { morto = true; cancelAnimationFrame(quadro); cancelAnimationFrame(anim); ro.disconnect(); ouve.abort(); gl.getExtension('WEBGL_lose_context')?.loseContext() }
  };

  /* ---------- Toque e mouse: arrastar gira, arrastar a arte move, pinça ou Ctrl + roda aproxima ---------- */
  const ouve = new AbortController(), on = (e, f, o) => tela.addEventListener(e, f, {signal: ouve.signal, ...o});
  const mira = e => { const r = tela.getBoundingClientRect(), b = base(), t = Math.tan(FOV / 2), x = ((e.clientX - r.left) / r.width * 2 - 1) * t * b.asp, y = (1 - (e.clientY - r.top) / r.height * 2) * t; return raio(m, b.olho, v3.un(v3.menos(v3.mais(v3.mais([0, 0, 0], b.dirt, x), b.cima, y), b.dir))) };
  const naPeca = (h, L) => { const ap = L?.ap; if (!h || !L?.visivel || !ap || !L.nArte) return false; const q = v3.menos(h.p, ap.p); return Math.hypot(...q) < Math.max(.022, ap.tam * .42) && v3.dot(q, ap.M.n) > -ap.tam * .5 };
  const naArte = h => { if (naPeca(h, A)) return A; for (const i of [...ordem].reverse()) { const L = camadas.get(i); if (naPeca(h, L)) return L } return null };
  const dedos = new Map(); let modo = '', inicio = null, afasta = 0;
  on('pointerdown', e => {
    if (!m) return; dedos.set(e.pointerId, e); cancelAnimationFrame(anim); try { tela.setPointerCapture(e.pointerId) } catch {}
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; modo = 'pinca'; afasta = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); return }
    const h = mira(e); inicio = {x: e.clientX, y: e.clientY, h, cam: {...cam}, mexeu: false}; const L = naArte(h); if (L && L !== A) aoEscolher?.(L.id); modo = L ? 'arte' : 'gira';
  });
  let espera = null;
  on('pointermove', e => {
    if (!m) return;
    if (!dedos.has(e.pointerId)) { if (e.pointerType === 'mouse') { const h = mira(e), r = h && m.RT[h.tri] !== 255 ? m.RT[h.tri] : -1, a = naArte(h), s = a || (A.ap && r === codigo(A.ap.reg, A.ap.lado)) ? -1 : r; tela.style.cursor = a ? 'move' : r >= 0 ? 'pointer' : 'grab'; if (s !== sobre) { sobre = s; pede() } } return }
    dedos.set(e.pointerId, e);
    if (modo === 'pinca' && dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), k = afasta / Math.max(d, 1); cam.alt = Math.max(.22, Math.min(m.altura * 1.3, cam.alt * k)); cam.larg = (cam.larg || 0) * k; afasta = d; return pede() }
    if (!inicio) return; const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y; if (!inicio.mexeu && Math.hypot(dx, dy) < 6) return; inicio.mexeu = true; if (sobre >= 0) sobre = -1;
    if (modo === 'gira') { tela.style.cursor = 'grabbing'; cam.yaw = inicio.cam.yaw - dx * .009; if (e.pointerType === 'mouse') cam.pit = Math.max(-.5, Math.min(1.1, inicio.cam.pit + dy * .006)); pede() }
    else if (modo === 'arte') { if (!espera) requestAnimationFrame(() => { const x = espera; espera = null; if (!x || modo !== 'arte') return; const h = mira(x); if (h) aoMover?.(S.leva(h.tri, h.p), false) }); espera = e }
  });
  const larga = (e, cancelou) => {
    dedos.delete(e.pointerId); if (modo === 'pinca') { if (!dedos.size) modo = ''; inicio = null; return }
    const i = inicio, md = modo; inicio = null; modo = ''; espera = null; if (!i || cancelou) return;
    if (md === 'arte' && i.mexeu) return aoMover?.(true, true);
    if (md === 'arte') return; if (!i.mexeu && i.h) { const r = m.RT[i.h.tri]; if (r !== 255) aoTocar?.(m.ids[r % 64], r >= 64 ? 'direito' : 'esquerdo', i.h) }
  };
  on('pointerup', e => larga(e)); on('pointercancel', e => larga(e, true)); on('pointerleave', () => { if (sobre >= 0) { sobre = -1; pede() } });
  on('touchstart', e => { if (e.touches.length > 1 || (m && naArte(mira(e.touches[0])))) e.preventDefault() }, {passive: false});
  on('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const k = Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .006); cam.alt = Math.max(.22, Math.min(m.altura * 1.3, cam.alt * k)); cam.larg = (cam.larg || 0) * k; pede() }, {passive: false});
  on('webglcontextlost', e => { e.preventDefault(); if (!morto) aoPerder?.() });
  const ro = new ResizeObserver(pede); ro.observe(tela);
  return S;
};
}
