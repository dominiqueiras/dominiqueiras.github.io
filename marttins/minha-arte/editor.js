/* Editor do desenho do cliente: confere o arquivo, recorta, gira, tira o fundo do papel e retoca.
   Tudo acontece na memória do aparelho. Nada é enviado, gravado ou registrado. */
{
const MB = 10, MP = 25, LADO = 2048, PASSOS = 10, RAD = Math.PI / 180;
const erro = t => Object.assign(Error(t), {claro: true});

/* ---------- O tipo vem dos bytes, nunca do nome do arquivo ---------- */
const confere = b => {
  const v = new DataView(b), n = v.byteLength, tx = (i, k) => { let s = ''; for (let j = i; j < Math.min(i + k, n); j++) s += String.fromCharCode(v.getUint8(j)); return s };
  const outro = 'Use uma imagem PNG, JPEG ou WebP. Se for outro tipo, tire um print do desenho e envie o print.';
  if (n < 24) throw erro('O arquivo está vazio ou incompleto. Salve o desenho de novo e tente outra vez.');
  if (v.getUint32(0) === 0x89504e47 && v.getUint32(4) === 0x0d0a1a0a) {
    if (tx(12, 4) !== 'IHDR') throw erro('Este PNG está danificado. Salve o desenho de novo e tente outra vez.');
    let fim = false; for (let i = 8; i + 12 <= n;) { const k = tx(i + 4, 4); if (k === 'acTL') throw erro('Esta imagem é animada. Envie uma versão parada, como um print do quadro que você quer.'); if (k === 'IEND') { fim = true; break } i += 12 + v.getUint32(i) }
    if (!fim) throw erro('Este PNG está incompleto ou danificado. Salve o desenho de novo e tente outra vez.');
    return ['image/png', v.getUint32(16), v.getUint32(20)];
  }
  if (v.getUint16(0) === 0xffd8) {
    for (let i = 2; i + 9 < n;) {
      if (v.getUint8(i) !== 0xff) { i++; continue } const m = v.getUint8(i + 1);
      if (m === 0xff) { i++; continue } if (m === 1 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue }
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return ['image/jpeg', v.getUint16(i + 7), v.getUint16(i + 5)];
      if (m === 0xda || m === 0xd9) break; i += 2 + v.getUint16(i + 2);
    }
    throw erro('Este JPEG está danificado. Salve o desenho de novo e tente outra vez.');
  }
  if (tx(0, 4) === 'RIFF' && tx(8, 4) === 'WEBP') {
    if (v.getUint32(4, true) + 8 > n + 1) throw erro('Este WebP está incompleto ou danificado. Salve o desenho de novo e tente outra vez.');
    const k = tx(12, 4), u24 = i => v.getUint16(i, true) | v.getUint8(i + 2) << 16;
    if (k === 'VP8X' && n > 30) { if (v.getUint8(20) & 2) throw erro('Esta imagem é animada. Envie uma versão parada, como um print do quadro que você quer.'); return ['image/webp', u24(24) + 1, u24(27) + 1] }
    if (k === 'VP8L' && n > 25) { const q = v.getUint32(21, true); return ['image/webp', (q & 0x3fff) + 1, (q >> 14 & 0x3fff) + 1] }
    if (k === 'VP8 ' && n > 30) return ['image/webp', v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
    throw erro('Este WebP está danificado. Salve o desenho de novo e tente outra vez.');
  }
  if (tx(4, 4) === 'ftyp') throw erro('Este formato (HEIC ou AVIF) não abre aqui. Exporte a foto como JPEG ou tire um print dela e envie o print.');
  if (tx(0, 3) === 'GIF') throw erro('GIF não é aceito. Tire um print do desenho e envie o print.');
  if (tx(0, 4) === '%PDF') throw erro('PDF não é aceito. Tire um print da página com o desenho e envie o print.');
  if (/<(svg|\?xml|!doctype|html)/i.test(tx(0, 400))) throw erro('Arquivo SVG ou de página não é aceito. Exporte o desenho como PNG e tente de novo.');
  throw erro(outro);
};
const decodifica = async (b, tipo) => {
  const blob = new Blob([b], {type: tipo});
  try { return await createImageBitmap(blob, {imageOrientation: 'from-image'}) } catch {}
  const u = URL.createObjectURL(blob);
  try { const i = new Image(); i.src = u; await i.decode(); return i } catch { throw erro('A imagem não abriu. Ela pode estar danificada ou ser grande demais para este aparelho. Tente um print do desenho.') }
  finally { URL.revokeObjectURL(u) }
};
const le = async arq => {
  if (arq.size > MB * 1048576) throw erro(`O arquivo passa de ${MB} MB. Tire um print do desenho e envie o print, que é bem menor.`);
  const b = await arq.arrayBuffer().catch(() => { throw erro('O arquivo não pôde ser lido. Escolha de novo.') });
  const [tipo, w, h] = confere(b); if (!w || !h) throw erro('Esta imagem não informa o tamanho. Salve o desenho de novo e tente outra vez.');
  if (w * h > MP * 1e6) throw erro(`A imagem tem mais de ${MP} megapixels. Diminua a foto ou tire um print do desenho.`);
  const i = await decodifica(b, tipo), iw = i.width, ih = i.height, k = Math.min(1, LADO / Math.max(iw, ih));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
  const x = c.getContext('2d', {willReadFrequently: true}); if (!x) throw erro('Faltou memória para abrir a imagem. Feche outras abas e tente de novo.');
  x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); i.close?.();
  const d = x.getImageData(0, 0, c.width, c.height).data; let furos = 0; for (let p = 3; p < d.length; p += 4) if (d[p] < 250) furos++;
  c.width = c.height = 0;
  const s = {w: 0, h: 0, d, M: null, quartos: 0, fino: 0, corte: null, limpa: false, forca: 40, menor: k < 1, vazado: furos > d.length / 4 * .02, novo: true};
  s.w = Math.round(iw * k) || 1; s.h = Math.round(ih * k) || 1; s.M = new Uint8Array(s.w * s.h); return s;
};

/* ---------- Geometria: o corte é guardado a partir do centro, no quadro já girado ---------- */
const ang = s => (s.quartos * 90 + s.fino) * RAD;
const quadro = s => { const a = ang(s), c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)); return [s.w * c + s.h * n, s.w * n + s.h * c] };
const prende = s => { const [W, H] = quadro(s), c = s.corte, m = Math.min(12, W, H); c.w = Math.max(m, Math.min(W, c.w)); c.h = Math.max(m, Math.min(H, c.h)); c.x = Math.max(-W / 2, Math.min(W / 2 - c.w, c.x)); c.y = Math.max(-H / 2, Math.min(H / 2 - c.h, c.y)) };
const inteiro = s => { const [W, H] = quadro(s); s.corte = {x: -W / 2, y: -H / 2, w: W, h: H} };
const volta = (s, x, y) => { const a = -ang(s), c = Math.cos(a), n = Math.sin(a); return [x * c - y * n + s.w / 2, x * n + y * c + s.h / 2] };
const poe = (x, s, img) => { x.rotate(ang(s)); x.drawImage(img, -s.w / 2, -s.h / 2) };

/* ---------- Fundo do papel: mede a luz em blocos, para foto com iluminação desigual ---------- */
const B = 32;
const mede = s => {
  const {w, h, d} = s, c = s.corte, q = [[c.x, c.y], [c.x + c.w, c.y], [c.x, c.y + c.h], [c.x + c.w, c.y + c.h]].map(p => volta(s, ...p));
  const x0 = Math.max(0, Math.min(...q.map(p => p[0])) | 0), x1 = Math.min(w, Math.ceil(Math.max(...q.map(p => p[0])))), y0 = Math.max(0, Math.min(...q.map(p => p[1])) | 0), y1 = Math.min(h, Math.ceil(Math.max(...q.map(p => p[1]))));
  const nx = Math.ceil(w / B) + 1, ny = Math.ceil(h / B) + 1, bl = new Float32Array(nx * ny).fill(-1), H = new Uint32Array(256), Hb = new Uint32Array(256), pct = (T, n, f) => { let a = n * f, i = 255; while (i > 0 && (a -= T[i]) > 0) i--; return i };
  let n = 0; for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const p = (y * w + x) * 4; if (d[p+3] > 250) { H[Math.min(d[p], d[p+1], d[p+2])]++; n++ } }
  const g = n ? pct(H, n, .3) : 0; if (n < (x1 - x0) * (y1 - y0) / 4 * .3 || g < 110) return null;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    Hb.fill(0); let k = 0; const ax = Math.max(x0, i * B - B), bx = Math.min(x1, i * B + B), ay = Math.max(y0, j * B - B), by = Math.min(y1, j * B + B);
    for (let y = ay; y < by; y += 2) for (let x = ax; x < bx; x += 2) { const p = (y * w + x) * 4; if (d[p+3] > 250) { Hb[Math.min(d[p], d[p+1], d[p+2])]++; k++ } }
    if (k > 20) { const v = pct(Hb, k, .25); if (v > g * .62) bl[j * nx + i] = v }
  }
  // blocos sem papel à vista (preto cheio) herdam a luz dos vizinhos
  for (let volta = 0; volta < 80; volta++) { const o = bl.slice(); let falta = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (o[j * nx + i] < 0) { let t = 0, k = 0; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < nx && v < ny && o[v * nx + u] >= 0) { t += o[v * nx + u]; k++ } } if (k) bl[j * nx + i] = t / k; else falta++ } if (!falta) break }
  for (let i = 0; i < bl.length; i++) if (bl[i] < 0) bl[i] = g;
  // cor média do papel, para tirar o tom claro da borda do traço
  let r = 0, v = 0, z = 0, k = 0; for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) { const p = (y * w + x) * 4, m = Math.min(d[p], d[p+1], d[p+2]); if (d[p+3] > 250 && m > g * .92) { r += d[p] / m; v += d[p+1] / m; z += d[p+2] / m; k++ } }
  return {bl, nx, cor: k ? [r / k, v / k, z / k] : [1, 1, 1]};
};
/* Recalcula um pedaço. Sem limpeza, cor e transparência ficam como vieram. M: 1 apagado, 2 trazido de volta. */
const processa = (s, x, papel, x0, y0, x1, y1) => {
  const {w, d, M} = s, W = x1 - x0, H = y1 - y0; if (W < 1 || H < 1) return; const o = x.createImageData(W, H), q = o.data, lo = .03 + s.forca * .0042, faixa = .16, P = s.limpa && papel;
  for (let y = y0; y < y1; y++) for (let i = x0; i < x1; i++) {
    const p = (y * w + i) * 4, z = ((y - y0) * W + i - x0) * 4, m = M[y * w + i], a0 = d[p+3]; if (m === 1 || !a0) continue;
    if (!P || m === 2) { q[z] = d[p]; q[z+1] = d[p+1]; q[z+2] = d[p+2]; q[z+3] = a0; continue }
    const fx = i / B, fy = y / B, ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, k = iy * P.nx + ix, L = P.bl, bg = (L[k] * (1 - u) + L[k+1] * u) * (1 - v) + (L[k + P.nx] * (1 - u) + L[k + P.nx + 1] * u) * v;
    let a = (1 - Math.min(d[p], d[p+1], d[p+2]) / bg - lo) / faixa; if (a <= 0) continue; if (a > 1) a = 1; a = a * a * (3 - 2 * a);
    for (let c = 0; c < 3; c++) q[z+c] = (d[p+c] - (1 - a) * Math.min(255, bg * P.cor[c])) / a; q[z+3] = a0 * a;
  }
  x.putImageData(o, x0, y0);
};

/* ---------- Tela do editor ---------- */
const HTML = `<header><h2 id="ed-t" tabindex="-1"></h2><button type="button" class="x" data-ed="cancela" aria-label="Cancelar"></button></header>
<div class="ed-mesa"><div class="ed-area"><canvas id="ed-c" aria-label="Desenho" role="img"></canvas><div id="ed-corte"><i></i>${[['no', 'superior esquerdo'], ['ne', 'superior direito'], ['so', 'inferior esquerdo'], ['se', 'inferior direito']].map(([k, t]) => `<button type="button" data-canto="${k}" aria-label="Canto ${t} do corte. Use as setas."></button>`).join('')}</div><b id="ed-ponta" hidden></b></div></div>
<div class="ed-lado"><p id="ed-aviso"></p>
<div data-ed-passo="1"><p>Arraste os cantos para deixar só o desenho.</p><div class="setas"><button type="button" data-ed="gira">Girar 90°</button><button type="button" data-ed="tudo">Imagem inteira</button></div>
<label for="ed-fino">Ajuste fino do giro <output id="ed-fino-v"></output></label><input type="range" id="ed-fino" min="-20" max="20" step="1"></div>
<div data-ed-passo="2"><label class="junto"><input type="checkbox" id="ed-limpa"> <span>Tirar o fundo claro do papel</span></label>
<div id="ed-forca-l"><label for="ed-forca">Força da limpeza <output id="ed-forca-v"></output></label><input type="range" id="ed-forca" min="0" max="100" step="5"></div>
<div class="setas" role="group" aria-label="Retoque"><button type="button" data-ed="borracha">Borracha</button><button type="button" data-ed="restaura">Trazer de volta</button><button type="button" data-ed="desfaz">Desfazer</button><button type="button" data-ed="refaz">Refazer</button></div>
<label for="ed-pincel">Tamanho do pincel <output id="ed-pincel-v"></output></label><input type="range" id="ed-pincel" min="4" max="90" step="2" value="24">
<div class="setas"><button type="button" data-ed="compara" aria-pressed="false">Ver original</button><button type="button" data-ed="zera">Restaurar tudo</button></div></div>
<p class="erro" id="ed-erro" role="alert"></p><p class="vh" id="ed-diz" role="status"></p>
<div class="ed-fim" id="ed-fim"><button type="button" class="btn" data-ed="segue"></button><button type="button" class="btn vaz" data-ed="volta"></button></div>
<div class="ed-fim" id="ed-sair" role="group" aria-label="Descartar edição" hidden><p>Descartar as mudanças nesta imagem?</p><button type="button" class="btn vaz" data-ed="descarta">Descartar</button><button type="button" class="btn" data-ed="fica">Continuar editando</button></div></div>`;

const edita = (s, {dlg, abre, fecha, foto}) => new Promise(resolve => {
  dlg.innerHTML = HTML; const $ = q => dlg.querySelector(q), fim = new AbortController(), on = (e, t, f, o) => e.addEventListener(t, f, {signal: fim.signal, ...o});
  const antes = {quartos: s.quartos, fino: s.fino, corte: s.corte && {...s.corte}, limpa: s.limpa, forca: s.forca, M: s.M.slice()};
  const O = document.createElement('canvas'), P = document.createElement('canvas'); O.width = P.width = s.w; O.height = P.height = s.h;
  O.getContext('2d').putImageData(new ImageData(s.d, s.w, s.h), 0, 0); const px = P.getContext('2d', {willReadFrequently: true});
  const c = $('#ed-c'), area = $('.ed-area'), box = $('#ed-corte'), ponta = $('#ed-ponta');
  let passo = 1, esc = 1, papel = null, ferr = 'borracha', original = false, mudou = false, saida = null, pedido = 0, feitos = [], refeitos = [], ponto = null, feito = false;
  if (!s.corte) inteiro(s);
  const vista = () => { if (passo === 2) return s.corte; const [w, h] = quadro(s); return {x: -w / 2, y: -h / 2, w, h} };
  const pinta = () => { pedido ||= requestAnimationFrame(() => { pedido = 0; if (feito) return;
    const m = area.parentNode, st = getComputedStyle(m), v = vista(), aw = m.clientWidth - parseFloat(st.paddingLeft) * 2, ah = m.clientHeight - parseFloat(st.paddingTop) * 2, dpr = Math.min(2, devicePixelRatio || 1);
    esc = Math.max(.01, Math.min(aw / v.w, ah / v.h)); const w = Math.max(1, v.w * esc), h = Math.max(1, v.h * esc);
    area.style.width = w + 'px'; area.style.height = h + 'px'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.scale(esc * dpr, esc * dpr); x.translate(-v.x, -v.y); poe(x, s, passo === 1 || original ? O : P);
    if (passo === 1) { const k = s.corte; Object.assign(box.style, {left: (k.x - v.x) * esc + 'px', top: (k.y - v.y) * esc + 'px', width: k.w * esc + 'px', height: k.h * esc + 'px'}) }
  }) };
  const refaz = () => { processa(s, px, papel, 0, 0, s.w, s.h); pinta() }; let agenda = 0; const refazJa = () => { agenda ||= requestAnimationFrame(() => { agenda = 0; if (!feito) refaz() }) };
  const diz = t => $('#ed-diz').textContent = t;
  const botoes = () => {
    $('#ed-fino').value = s.fino; $('#ed-fino-v').textContent = s.fino + '°'; $('#ed-limpa').checked = s.limpa; $('#ed-limpa').disabled = !papel; $('#ed-forca').value = s.forca; $('#ed-forca-v').textContent = s.forca + '%'; $('#ed-forca-l').hidden = !s.limpa || !papel;
    $('#ed-pincel-v').textContent = $('#ed-pincel').value + ' px'; for (const f of ['borracha', 'restaura']) $(`[data-ed=${f}]`).setAttribute('aria-pressed', ferr === f);
    const D = $('[data-ed=desfaz]'), R = $('[data-ed=refaz]'); D.setAttribute('aria-disabled', !feitos.length); R.setAttribute('aria-disabled', !refeitos.length); D.textContent = feitos.length ? `Desfazer (${feitos.length})` : 'Desfazer'; R.textContent = refeitos.length ? `Refazer (${refeitos.length})` : 'Refazer';
    $('[data-ed=compara]').setAttribute('aria-pressed', original);
  };
  const vai = n => {
    passo = n; original = false; dlg.dataset.passo = n; dlg.querySelectorAll('[data-ed-passo]').forEach(e => e.hidden = +e.dataset.edPasso !== n); box.hidden = n !== 1; ponta.hidden = true; $('#ed-erro').textContent = '';
    $('#ed-t').textContent = foto ? 'Enquadre a foto' : n === 1 ? 'Recorte o desenho' : 'Limpe o fundo'; $('[data-ed=segue]').textContent = foto ? 'Usar esta foto' : n === 1 ? 'Continuar' : 'Usar no corpo'; $('[data-ed=volta]').textContent = n === 1 ? 'Cancelar' : 'Voltar ao recorte';
    c.tabIndex = n === 2 ? 0 : -1; c.setAttribute('role', n === 2 ? 'application' : 'img'); c.setAttribute('aria-label', n === 2 ? 'Desenho. Pinte com o dedo ou o mouse. No teclado, setas movem o pincel e espaço pinta.' : 'Imagem inteira com a área de corte');
    if (n === 2) { papel = mede(s); if (s.novo) { s.limpa = !!papel && !s.vazado; s.novo = false } refaz() }
    $('#ed-aviso').textContent = n === 1 ? (s.menor ? `A imagem foi reduzida para ${LADO} px no lado maior.` : '') : papel ? 'O tom atrás do desenho imita a pele. O que sobrar aqui vai para o manequim.' : s.vazado ? 'Este desenho já tem fundo transparente. Use a borracha se quiser retocar.' : 'O fundo não é claro o bastante para sair sozinho. Use a borracha ou siga só com o recorte.';
    botoes(); pinta();
  };
  const encerra = r => { if (feito) return; feito = true; fim.abort(); ro.disconnect(); feitos = refeitos = []; O.width = P.width = c.width = 0; if (!r) Object.assign(s, antes); dlg.innerHTML = ''; resolve(r) };
  const sai = () => { if (!mudou) return fecha(dlg); $('#ed-fim').hidden = true; $('#ed-sair').hidden = false; $('[data-ed=fica]').focus() };
  /* Resultado: corte aplicado direto no original, aparado no que está visível. */
  const conclui = async () => {
    const k = s.corte, R = document.createElement('canvas'); R.width = Math.max(1, Math.round(k.w)); R.height = Math.max(1, Math.round(k.h)); const x = R.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.translate(-k.x, -k.y); poe(x, s, P);
    const q = x.getImageData(0, 0, R.width, R.height).data; let a = R.width, b = R.height, e = -1, f = -1, n = 0, mi = 255, ma = 0, op = 0;
    for (let y = 0, p = 0; y < R.height; y++) for (let i = 0; i < R.width; i++, p += 4) if (q[p+3] > 24) { n++; if (i < a) a = i; if (i > e) e = i; if (y < b) b = y; if (y > f) f = y; const m = Math.min(q[p], q[p+1], q[p+2]); if (m < mi) mi = m; if (m > ma) ma = m; if (q[p+3] > 250) op++ }
    if (n < 25 || (op > R.width * R.height * .98 && ma - mi < 14)) { $('#ed-erro').textContent = 'Não sobrou desenho nesta área. Diminua a força da limpeza, traga partes de volta ou refaça o recorte.'; return }
    const S = document.createElement('canvas'), w = e - a + 1, h = f - b + 1; S.width = w; S.height = h; S.getContext('2d').drawImage(R, -a, -b); R.width = 0;
    const blob = await new Promise(ok => S.toBlob(ok, 'image/png')); S.width = 0; if (feito) return; if (!blob) { $('#ed-erro').textContent = 'Faltou memória para montar o desenho. Recorte uma área menor e tente de novo.'; return }
    saida = {url: URL.createObjectURL(blob), razao: w / h, sessao: s}; fecha(dlg);
  };
  /* Foto: o recorte vira uma imagem nova, sem os dados do arquivo e sem o que ficou de fora. */
  const concluiFoto = () => { const k = s.corte, R = document.createElement('canvas'); R.width = Math.max(1, Math.round(k.w)); R.height = Math.max(1, Math.round(k.h)); const x = R.getContext('2d'); if (!x) { $('#ed-erro').textContent = 'Faltou memória para abrir a foto. Recorte uma área menor e tente de novo.'; return } x.fillStyle = '#fff'; x.fillRect(0, 0, R.width, R.height); x.imageSmoothingQuality = 'high'; x.translate(-k.x, -k.y); poe(x, s, O); s.novo = false; saida = {tela: R, sessao: s}; fecha(dlg) };
  /* Retoque */
  const traco = (x0, y0, x1, y1, r) => { // pinta a máscara ao longo do segmento e devolve o pedaço tocado
    const v = ferr === 'borracha' ? 1 : 2, X0 = Math.max(0, Math.floor(Math.min(x0, x1) - r)), X1 = Math.min(s.w, Math.ceil(Math.max(x0, x1) + r) + 1), Y0 = Math.max(0, Math.floor(Math.min(y0, y1) - r)), Y1 = Math.min(s.h, Math.ceil(Math.max(y0, y1) + r) + 1), dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const t = Math.max(0, Math.min(1, ((x + .5 - x0) * dx + (y + .5 - y0) * dy) / l)), a = x + .5 - x0 - t * dx, b = y + .5 - y0 - t * dy; if (a * a + b * b <= r * r) s.M[y * s.w + x] = v }
    if (X1 > X0 && Y1 > Y0) processa(s, px, papel, X0, Y0, X1, Y1); return [X0, Y0, X1, Y1];
  };
  let acao = null;
  const comeca = () => acao = {M: s.M.slice(), r: [s.w, s.h, 0, 0]}, soma = b => { const r = acao.r; r[0] = Math.min(r[0], b[0]); r[1] = Math.min(r[1], b[1]); r[2] = Math.max(r[2], b[2]); r[3] = Math.max(r[3], b[3]) };
  const pedaco = (M, [a, b, e, f]) => { const o = new Uint8Array((e - a) * (f - b)); for (let y = b; y < f; y++) o.set(M.subarray(y * s.w + a, y * s.w + e), (y - b) * (e - a)); return o };
  const cola = (o, [a, b, e, f]) => { for (let y = b; y < f; y++) s.M.set(o.subarray((y - b) * (e - a), (y - b + 1) * (e - a)), y * s.w + a); processa(s, px, papel, a, b, e, f); pinta() };
  const termina = () => { const {M, r} = acao; acao = null; if (r[2] <= r[0] || r[3] <= r[1]) return; feitos.push({r, de: pedaco(M, r), para: pedaco(s.M, r)}); if (feitos.length > PASSOS) feitos.shift(); refeitos = []; mudou = true; botoes() };
  const raio = () => $('#ed-pincel').value / 2 / esc, noDesenho = (x, y) => volta(s, x / esc + s.corte.x, y / esc + s.corte.y);
  const mostraPonta = (x, y) => { const t = +$('#ed-pincel').value; ponta.hidden = false; Object.assign(ponta.style, {left: x - t / 2 + 'px', top: y - t / 2 + 'px', width: t + 'px', height: t + 'px'}) };
  const pega = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }; let dedo = null, ult = null;
  on(c, 'pointerdown', e => { if (passo !== 2 || dedo !== null || e.button) return; e.preventDefault(); c.focus({preventScroll: true}); original = false; dedo = e.pointerId; try { c.setPointerCapture(dedo) } catch {} const p = pega(e); comeca(); ult = noDesenho(...p); soma(traco(...ult, ...ult, raio())); mostraPonta(...p); pinta() });
  on(c, 'pointermove', e => { if (passo !== 2) return; const p = pega(e); mostraPonta(...p); if (e.pointerId !== dedo) return; const n = noDesenho(...p); soma(traco(...ult, ...n, raio())); ult = n; pinta() });
  for (const ev of ['pointerup', 'pointercancel']) on(c, ev, e => { if (e.pointerId !== dedo) return; dedo = null; termina(); if (e.pointerType !== 'mouse') ponta.hidden = true });
  on(c, 'pointerleave', () => { if (dedo === null) ponta.hidden = true });
  on(c, 'keydown', e => { if (passo !== 2) return; const w = c.clientWidth, h = c.clientHeight, m = {ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8]}[e.key]; ponto ||= [w / 2, h / 2];
    if (m) { e.preventDefault(); ponto = [Math.max(0, Math.min(w, ponto[0] + m[0])), Math.max(0, Math.min(h, ponto[1] + m[1]))]; mostraPonta(...ponto) }
    else if (e.key === ' ') { e.preventDefault(); original = false; comeca(); const p = noDesenho(...ponto); soma(traco(...p, ...p, raio())); termina(); mostraPonta(...ponto); pinta() } });
  /* Corte */
  const puxa = (k, dx, dy, c0 = {...s.corte}) => { const n = {...c0}, m = 12;
    if (!k) { n.x += dx; n.y += dy } else { const [W, H] = quadro(s);
      if (k[1] === 'o') { const d = Math.max(-W / 2 - c0.x, Math.min(c0.w - m, dx)); n.x = c0.x + d; n.w = c0.w - d } else n.w = Math.max(m, Math.min(W / 2 - c0.x, c0.w + dx));
      if (k[0] === 'n') { const d = Math.max(-H / 2 - c0.y, Math.min(c0.h - m, dy)); n.y = c0.y + d; n.h = c0.h - d } else n.h = Math.max(m, Math.min(H / 2 - c0.y, c0.h + dy)) }
    s.corte = n; prende(s); mudou = true; pinta() };
  let arr = null;
  on(box, 'pointerdown', e => { if (e.button || arr) return; e.preventDefault(); const b = e.target.closest('[data-canto]'); b?.focus({preventScroll: true}); arr = {id: e.pointerId, k: b?.dataset.canto || '', x: e.clientX, y: e.clientY, c: {...s.corte}}; box.setPointerCapture(e.pointerId) });
  on(box, 'pointermove', e => { if (arr?.id === e.pointerId) puxa(arr.k, (e.clientX - arr.x) / esc, (e.clientY - arr.y) / esc, arr.c) }); for (const ev of ['pointerup', 'pointercancel']) on(box, ev, () => arr = null);
  on(box, 'keydown', e => { const m = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key], k = e.target.dataset.canto; if (!m || !k) return; e.preventDefault(); const p = Math.max(s.w, s.h) * .02; puxa(k, m[0] * p, m[1] * p); diz(`Corte de ${Math.round(s.corte.w)} por ${Math.round(s.corte.h)} pixels.`) });
  on(dlg, 'input', e => { const i = e.target.id, v = +e.target.value;
    if (i === 'ed-fino') { const [W, H] = quadro(s), cheio = s.corte.w > W - 1 && s.corte.h > H - 1; s.fino = v; cheio ? inteiro(s) : prende(s); mudou = true; pinta() }
    else if (i === 'ed-forca') { s.forca = v; mudou = true; refazJa() } else if (i === 'ed-limpa') { s.limpa = e.target.checked; mudou = true; refaz() } botoes() });
  on(dlg, 'click', e => { const b = e.target.closest('[data-ed]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; $('#ed-erro').textContent = '';
    ({
      cancela: sai, descarta: () => fecha(dlg), fica: () => { $('#ed-sair').hidden = true; $('#ed-fim').hidden = false; $('#ed-t').focus() },
      volta: () => { if (passo === 1) return sai(); vai(1); $('#ed-t').focus() }, segue: () => { if (foto) return concluiFoto(); if (passo === 2) return conclui(); vai(2); $('#ed-t').focus() },
      gira: () => { const k = s.corte; s.quartos = (s.quartos + 1) % 4; s.corte = {x: -k.y - k.h, y: k.x, w: k.h, h: k.w}; prende(s); mudou = true; pinta() }, tudo: () => { s.quartos = s.fino = 0; inteiro(s); mudou = true; botoes(); pinta(); diz('Imagem inteira.') },
      borracha: () => ferr = 'borracha', restaura: () => ferr = 'restaura', compara: () => { original = !original; pinta() },
      desfaz: () => { const a = feitos.pop(); refeitos.push(a); cola(a.de, a.r); diz(feitos.length ? 'Desfeito.' : 'Desfeito. Não há mais o que desfazer.') }, refaz: () => { const a = refeitos.pop(); feitos.push(a); cola(a.para, a.r); diz(refeitos.length ? 'Refeito.' : 'Refeito. Não há mais o que refazer.') },
      zera: () => { comeca(); s.M.fill(0); acao.r = [0, 0, s.w, s.h]; termina(); s.limpa = false; refaz(); diz('Desenho original de volta. Desfazer recupera os retoques.') }
    })[b.dataset.ed]?.(); if (!feito) botoes() });
  on(dlg, 'cancel', e => { if (!mudou) return; e.preventDefault(); sai() });
  on(dlg, 'close', () => encerra(saida)); const ro = new ResizeObserver(pinta); ro.observe(area.parentNode);
  if (foto) $('[data-ed-passo="1"] p').textContent = 'Deixe só a parte do corpo que você quer tatuar. Corte rosto, documentos e placas.';
  vai(1); abre(); $('#ed-t').focus(); botoes(); pinta();
});
window.MINHA_ARTE = {le, edita, confere};
}
