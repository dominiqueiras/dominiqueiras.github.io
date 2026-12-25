/* Montagem sobre a foto do cliente. Tudo é desenhado na memória do aparelho: a foto não é enviada, gravada nem registrada.
   Posições e tamanhos ficam em pixels da foto recortada, então aproximar ou mover a vista não muda a arte de lugar. */
window.MINHA_FOTO = ({mesa, tela, caixa, pecas, ativa, obra, aoEscolher, aoMudar}) => {
  const RAD = Math.PI / 180, fim = new AbortController(), on = (e, t, f, o) => e.addEventListener(t, f, {signal: fim.signal, ...o}), prende = (v, a, b) => Math.max(a, Math.min(b, v));
  let base = null, z = 1, cx = .5, cy = .5, antes = false, pedido = 0, morto = false; const tintas = new Map();

  /* Flash chega em papel branco: o claro vira transparência. O desenho do cliente já vem limpo do editor. */
  const tinta = o => {
    const t = tintas.get(o.imagem); if (t) return t.c; const novo = {c: null}; tintas.set(o.imagem, novo);
    const i = new Image(); i.onload = () => {
      if (morto || tintas.get(o.imagem) !== novo) return; const k = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'), w = c.width = Math.max(1, Math.round(i.naturalWidth * k)), h = c.height = Math.max(1, Math.round(i.naturalHeight * k)), x = c.getContext('2d', {willReadFrequently: true});
      x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, h);
      if (o.propria) novo.c = c; else {
        const q = x.getImageData(0, 0, w, h), d = q.data; let a = w, b = h, e = 0, f = 0;
        for (let y = 0, p = 0; y < h; y++) for (let u = 0; u < w; u++, p += 4) { const v = prende((248 - Math.min(d[p], d[p+1], d[p+2])) / 236, 0, 1) * d[p+3] / 255; if (v > .06) { if (u < a) a = u; if (u > e) e = u; if (y < b) b = y; if (y > f) f = y } for (let n = 0; n < 3; n++) d[p+n] = v ? prende((d[p+n] - (1 - v) * 255) / v, 0, 255) : 0; d[p+3] = v * 255 }
        x.putImageData(q, 0, 0); const r = novo.c = document.createElement('canvas'); r.width = Math.max(1, e - a + 1); r.height = Math.max(1, f - b + 1); r.getContext('2d').drawImage(c, -a, -b); c.width = 0;
      }
      pede();
    }; i.src = o.imagem; return null;
  };
  /* Curva: enrola o desenho como em um cilindro, no sentido da largura dele. */
  const forma = p => {
    const t = tinta(obra(p.arte)); if (!t) return null; const f = p.f, lado = Math.max(t.width, t.height); if (!f.curva) return {c: t, lado};
    const k = obra(p.arte).imagem + ' ' + f.curva; if (f.guarda?.k === k) return f.guarda;
    const a = f.curva / 100 * 150 * RAD, w = Math.max(1, Math.round(2 * Math.sin(a / 2) / a * t.width)), c = document.createElement('canvas'); c.width = w; c.height = t.height; const x = c.getContext('2d'), u = X => prende(Math.asin(prende((X - w / 2) * a / t.width, -1, 1)) / a + .5, 0, 1) * t.width;
    for (let X = 0; X < w; X++) { const s = u(X), e = u(X + 1); x.drawImage(t, s, 0, Math.max(.5, e - s), t.height, X, 0, 1, t.height) }
    return f.guarda = {k, c, lado};
  };
  const comeca = p => { const n = pecas().filter(q => q.f?.w).length; Object.assign(p.f, {x: base.width * (.5 + n * .06), y: base.height * (.5 + n * .06), w: Math.max(base.width, base.height) * .3}) };
  const artes = x => { for (const p of pecas()) { if (!p.visivel) continue; if (!p.f.w) comeca(p); const m = forma(p); if (!m) continue; const f = p.f, k = f.w / m.lado;
    x.save(); x.translate(f.x, f.y); x.rotate(f.giro * RAD); x.scale(f.eh * k, f.ev * k); x.globalAlpha = f.forca / 100 * (f.mistura ? .92 : 1); x.globalCompositeOperation = f.mistura ? 'multiply' : 'source-over'; x.imageSmoothingQuality = 'high'; x.drawImage(m.c, -m.c.width / 2, -m.c.height / 2); x.restore() } };
  const vista = () => { const w = mesa.clientWidth, h = mesa.clientHeight, s = Math.min(w / base.width, h / base.height) * z, l = w / s / base.width / 2, a = h / s / base.height / 2; cx = l >= .5 ? .5 : prende(cx, l, 1 - l); cy = a >= .5 ? .5 : prende(cy, a, 1 - a); return {w, h, s, x: w / 2 - cx * base.width * s, y: h / 2 - cy * base.height * s} };
  const pinta = () => { pedido = 0; if (morto || !base || !mesa.clientWidth) return; const v = vista(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(v.w * d), H = Math.round(v.h * d); if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H }
    const x = tela.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(v.s * d, 0, 0, v.s * d, v.x * d, v.y * d); x.imageSmoothingQuality = 'high'; x.drawImage(base, 0, 0); x.beginPath(); x.rect(0, 0, base.width, base.height); x.clip(); if (!antes) artes(x);
    const p = ativa(), m = p?.visivel && !antes && p.f?.w && forma(p); caixa.hidden = !m; if (m) { const f = p.f, k = f.w / m.lado * v.s, a = Math.max(24, m.c.width * k), b = Math.max(24, m.c.height * k); Object.assign(caixa.style, {width: a + 'px', height: b + 'px', transform: `translate(${v.x + f.x * v.s - a / 2}px,${v.y + f.y * v.s - b / 2}px) rotate(${f.giro}deg)`}) } };
  const pede = () => { pedido ||= requestAnimationFrame(pinta) };
  const S = {
    get zoom() { return z }, get antes() { return antes }, set antes(v) { antes = v; pede() }, pede,
    foto: c => { if (base && base !== c) base.width = 0; base = c; z = 1; cx = cy = .5; antes = false; pede() }, get base() { return base },
    /* A arte acompanha a foto quando o recorte ou o giro dela mudam. */
    remapeia: (a, b) => { const g = (b.quartos - a.quartos) * 90 + b.fino - a.fino, c = Math.cos(g * RAD), n = Math.sin(g * RAD); for (const {f} of pecas()) if (f?.w) { const x = f.x + a.corte.x, y = f.y + a.corte.y; f.x = prende(x * c - y * n - b.corte.x, 0, b.corte.w); f.y = prende(x * n + y * c - b.corte.y, 0, b.corte.h); f.giro = ((f.giro + g + 540) % 360) - 180 } },
    aproxima: (k, px, py) => { const v = vista(), x = px ?? v.w / 2, y = py ?? v.h / 2, fx = (x - v.x) / v.s, fy = (y - v.y) / v.s, n = prende(z * k, 1, 6), s = v.s / z * n; z = n; cx = (fx - (x - v.w / 2) / s) / base.width; cy = (fy - (y - v.h / 2) / s) / base.height; pede() },
    inteira: () => { z = 1; cx = cy = .5; pede() },
    empurra: (dx, dy) => { const p = ativa(); if (!p?.f?.w) return; const u = Math.max(base.width, base.height) * .01; p.f.x = prende(p.f.x + dx * u, 0, base.width); p.f.y = prende(p.f.y + dy * u, 0, base.height); p.f.mexeu = true; pede() },
    centra: p => { p.f.w = 0; comeca(p); pede() }, lado: () => Math.max(base.width, base.height),
    pronta: async () => { for (let i = 0; i < 100 && pecas().some(p => p.visivel && !tinta(obra(p.arte))); i++) await new Promise(r => setTimeout(r, 50)) },
    exporta: async () => { await S.pronta(); const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const x = c.getContext('2d'); x.drawImage(base, 0, 0); artes(x); return c },
    esquece: u => tintas.delete(u),
    fim: () => { morto = true; fim.abort(); ro.disconnect(); cancelAnimationFrame(pedido); if (base) base.width = 0; base = null; for (const t of tintas.values()) if (t.c) t.c.width = 0; tintas.clear(); for (const p of pecas()) if (p.f) p.f.guarda = null; tela.width = tela.height = 1; caixa.hidden = true }
  };

  /* Toque e mouse: arrastar a arte move, o canto aumenta e gira, dois dedos aproximam a foto. */
  const onde = e => { const r = mesa.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  const nela = (p, x, y) => { const m = p?.visivel && p.f?.w && forma(p); if (!m || antes) return false; const v = vista(), f = p.f, dx = (x - v.x) / v.s - f.x, dy = (y - v.y) / v.s - f.y, c = Math.cos(-f.giro * RAD), n = Math.sin(-f.giro * RAD), k = f.w / m.lado, folga = 22 / v.s; return Math.abs(dx * c - dy * n) < Math.max(folga, m.c.width * k / 2) && Math.abs(dx * n + dy * c) < Math.max(folga, m.c.height * k / 2) };
  const qual = (x, y) => nela(ativa(), x, y) ? ativa() : [...pecas()].reverse().find(p => nela(p, x, y));
  const dedos = new Map(); let g = null;
  on(mesa, 'touchstart', e => { if (!base) return; const [x, y] = onde(e.touches[0]); if (e.touches.length > 1 || z > 1 || e.target.closest('.alca') || qual(x, y)) e.preventDefault() }, {passive: false});
  on(mesa, 'pointerdown', e => { if (!base || e.button) return; const p = onde(e); dedos.set(e.pointerId, p); try { mesa.setPointerCapture(e.pointerId) } catch {}
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; g = {t: 'pinca', d: Math.hypot(a[0] - b[0], a[1] - b[1])}; return }
    if (dedos.size > 2) return; const v = vista();
    if (e.target.closest('.alca')) { const f = ativa().f, dx = p[0] - v.x - f.x * v.s, dy = p[1] - v.y - f.y * v.s; g = {t: 'alca', d: Math.hypot(dx, dy) || 1, a: Math.atan2(dy, dx), w: f.w, giro: f.giro}; return }
    const q = qual(...p); if (q) { if (q !== ativa()) aoEscolher(q); g = {t: 'arte', p, x: q.f.x, y: q.f.y, q, s: v.s} } else g = {t: 'foto', p, cx, cy, s: v.s} });
  on(mesa, 'pointermove', e => { if (!dedos.has(e.pointerId) || !g) return; const p = onde(e); dedos.set(e.pointerId, p);
    if (g.t === 'pinca') { if (dedos.size < 2) return; const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); S.aproxima(d / Math.max(1, g.d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.d = d }
    else if (g.t === 'alca') { const v = vista(), f = ativa()?.f; if (!f) return; const dx = p[0] - v.x - f.x * v.s, dy = p[1] - v.y - f.y * v.s; f.w = prende(g.w * Math.hypot(dx, dy) / g.d, S.lado() * .03, S.lado() * 1.5); f.giro = Math.round(((g.giro + (Math.atan2(dy, dx) - g.a) / RAD + 540) % 360 + 360) % 360 - 180); f.mexeu = true; aoMudar(); pede() }
    else if (g.t === 'arte') { const f = g.q.f; f.x = prende(g.x + (p[0] - g.p[0]) / g.s, 0, base.width); f.y = prende(g.y + (p[1] - g.p[1]) / g.s, 0, base.height); f.mexeu = true; pede() }
    else if (z > 1) { cx = g.cx - (p[0] - g.p[0]) / g.s / base.width; cy = g.cy - (p[1] - g.p[1]) / g.s / base.height; pede() } });
  for (const t of ['pointerup', 'pointercancel']) on(mesa, t, e => { dedos.delete(e.pointerId); g = null; aoMudar() });
  on(mesa, 'wheel', e => { if (!base || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); S.aproxima(Math.exp(-e.deltaY * .004), ...onde(e)) }, {passive: false});
  on(mesa, 'keydown', e => { if (e.target !== mesa || !base) return; const m = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key], k = {'+': 1.25, '=': 1.25, '-': .8}[e.key]; if (m) S.empurra(...m); else if (k) S.aproxima(k); else if (e.key === 'Home') S.inteira(); else return; e.preventDefault() });
  const ro = new ResizeObserver(pede); ro.observe(mesa); return S;
};
