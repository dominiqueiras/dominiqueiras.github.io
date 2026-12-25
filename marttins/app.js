{
const C = window.CATALOGO, E = C.estudio, {contorno, REG, TRES, PROPRIA, FOTO, MURAL} = window.CORPO;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ESTILOS = ['Blackwork', 'Fine Line', 'Anime'], NSEI = 'Ainda não sei';
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const guarda = {
  le(k, p) { try { const v = JSON.parse(localStorage.getItem(k)) ?? p; return Array.isArray(v) === Array.isArray(p) && typeof v === typeof p ? v : p } catch { return p } },
  poe(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
};
/* Sem a chave MURAL.exemplos, nenhuma arte de exemplo entra na página: nem mural, nem seleção, nem simulador, nem mensagem. */
if (!MURAL?.exemplos) C.flashes = C.flashes.filter(f => !f.exemplo && !/^EX-/i.test(f.id));
const temMural = C.flashes.length > 0;
/* Exemplo é só inspiração: nunca aparece como disponível, reservado ou feito. Flash real vem primeiro no mural. */
C.flashes.sort((a, b) => !!a.exemplo - !!b.exemplo);
const flash = id => C.flashes.find(f => f.id === id), livre = f => f.exemplo || f.status === 'disponivel', feita = f => !f.exemplo && f.status === 'tatuado', cod = f => f.exemplo ? 'Exemplo' : f.id;
const tam = f => f.min && f.max ? `${f.min} a ${f.max} cm` : 'A combinar';
const anuncia = t => { $('#anuncio').textContent = ''; setTimeout(() => $('#anuncio').textContent = t, 60) };
const vaiPara = s => $(s).scrollIntoView({behavior: calmo.matches ? 'auto' : 'smooth', block: 'start'});

/* ---------- WhatsApp ---------- */
const zap = m => `https://wa.me/${E.whatsapp}?text=${encodeURIComponent(m)}`;
/* Canal da campanha (?utm_source=instagram): entra escrito na mensagem, à vista de quem envia. */
const CANAL = {instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', google: 'Google'}[(new URLSearchParams(location.search).get('utm_source') || '').toLowerCase()];
const canal = CANAL ? `\n\nCheguei pelo ${CANAL}.` : '';
const cita = (f, v = '') => f.propria ? `${f.nome}, desenho meu${v}` : f.exemplo ? `${f.nome} (${f.estilo}), desenho de exemplo do site${v}` : `${f.id}, ${f.nome} (${f.estilo})${v}`;
const linha = f => f.exemplo ? cita(f) : `${cita(f)}, ${f.min ? tam(f) : 'tamanho a combinar'}`;
const alvo = l => l.every(f => f.exemplo) ? 'de uma tattoo nessa linha' : l.length === 1 ? 'desta arte' : `destas ${l.length} artes`;
$$('[data-local]').forEach(e => { e.textContent = E.local ? `, no @${E.local}` : '' }); $$('[data-cidade]').forEach(e => { e.textContent = E.cidade });
const fone = E.whatsapp.replace(/^55(\d\d)(\d+)(\d{4})$/, '($1) $2-$3'); // o número visível acompanha o do painel
$$('[data-fone]').forEach(e => e.textContent = fone);
/* Contagem local, só neste navegador. O painel mostra em Ajustes. Guarda a origem do clique e nada do pedido. */
let origemRev = 'direto';
const conta = o => { const k = 'gm-cliques-' + o; guarda.poe(k, (+guarda.le(k, 0) || 0) + 1) };
$$('a[href^="https://wa.me/"]').forEach(a => a.href = zap('Olá, Gustavo!')); // todos com o número do painel; os textos vêm a seguir
$$('[data-oi]').forEach(a => a.href = zap('Olá, Gustavo! Vim pelo seu site e quero um orçamento.' + canal));
$('#b-duvida').href = zap('Olá, Gustavo! Vim pelo seu site e tenho uma dúvida.' + canal);
/* Instagram e dados estruturados acompanham o contato do painel. */
if (E.instagram) {
  const url = `https://www.instagram.com/${encodeURIComponent(E.instagram)}/`; $$('[data-insta]').forEach(a => a.href = url); $$('[data-arroba]').forEach(e => e.textContent = E.instagram);
  try { const d = JSON.parse($('#dados').textContent); d.telephone = '+' + E.whatsapp; d.sameAs = [url]; $('#dados').textContent = JSON.stringify(d) } catch {}
}

/* ---------- Janelas: o botão Voltar do navegador fecha a janela, sem sair do site ---------- */
let noHist = false, depois = null;
const abre = (s, link) => {
  const d = $(s); if (d.open) return;
  d.showModal(); document.documentElement.style.overflow = 'hidden';
  if (!noHist) try { history.pushState({janela: 1}, '', link ? '#' + link : undefined); noHist = true } catch {}
};
const fecha = (d, f) => { depois = f || null; d.close() };
$$('dialog').forEach(d => {
  d.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    const f = depois; depois = null;
    if (noHist) { noHist = false; history.back() }
    else if (/^#[a-z]+-\d+$/i.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search) } catch {}
    if (f) setTimeout(f, 60);
  });
  d.addEventListener('click', e => { if (e.target === d && d.id !== 'editor') d.close() });
});
addEventListener('popstate', () => { const d = $('dialog[open]'); if (d) { noHist = false; d.close() } });

/* ---------- Minha seleção ---------- */
/* Seleção de uma visita antiga: arte que saiu do mural sai daqui também, e o recado não fica sem dono. */
const texto = (o, v) => { const r = {...o}; for (const k in o) if (typeof v[k] === typeof o[k]) r[k] = v[k]; return r };
const salvas = guarda.le('gm-selecao', []); let sel = [...new Set(salvas)].filter(flash), sairam = salvas.length - sel.length, extra = texto({regiao: '', recado: ''}, guarda.le('gm-extra', {}));
if (sairam) { guarda.poe('gm-selecao', sel); if (!sel.length) { extra = {regiao: '', recado: ''}; guarda.poe('gm-extra', extra) } }
const MARCA = '<svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true"><path d="M3 2h16v21l-8-6-8 6z"/></svg>';
const alterna = id => {
  const tinha = sel.includes(id);
  sel = tinha ? sel.filter(i => i !== id) : [...sel, id];
  if (!sel.length) { extra = {regiao: '', recado: ''}; guarda.poe('gm-extra', extra) } // seleção vazia não deixa recado para trás
  guarda.poe('gm-selecao', sel);
  anuncia(`${flash(id).nome} ${tinha ? 'saiu da' : 'entrou na'} sua seleção.`);
  pintaSelecao();
};
const msgSelecao = l => `Olá, Gustavo! Vi no seu site e quero um orçamento ${alvo(l)}:\n\n${l.map(f => `• ${linha(f)}${livre(f) ? '' : ', aparece como reservada'}`).join('\n')}${extra.regiao ? `\n\nRegião: ${extra.regiao}` : ''}${extra.recado.trim() ? `\n\n${extra.recado.trim()}` : ''}\n\nPode me passar os valores e as datas?${canal}`;
const pintaSelecao = () => {
  $$('.conta').forEach(e => e.textContent = sel.length);
  document.body.classList.toggle('tem', !!sel.length);
  $$('[data-guarda]').forEach(b => {
    const f = flash(b.dataset.guarda), on = sel.includes(f.id);
    b.setAttribute('aria-pressed', on);
    if (b.classList.contains('guardar')) { b.setAttribute('aria-label', `Guardar ${f.nome} na seleção`); b.closest('.folha').classList.toggle('guardada', on) }
    else b.textContent = on ? 'Guardada na seleção' : 'Guardar na seleção';
  });
  const l = sel.map(flash), vai = l.filter(f => !feita(f));
  $('#selecao-c').innerHTML = (sairam ? `<p role="status">${sairam === 1 ? 'Uma arte que você guardou saiu do mural e foi tirada daqui.' : `${sairam} artes que você guardou saíram do mural e foram tiradas daqui.`}</p>` : '') + (!l.length
    ? '<p>Você ainda não guardou nenhuma arte. Toque no marcador das que gostar e elas aparecem aqui, mesmo se você fechar o site.</p><button type="button" class="btn" data-mural>Ver o mural</button>'
    : `<ul class="lista">${l.map(f => `<li><img src="${esc(f.imagem)}" alt=""><div><b>${esc(f.nome)}</b>${esc(cod(f))}, ${esc(tam(f))}${livre(f) ? '' : `<br>${feita(f) ? 'Já tatuada. Não vai na mensagem.' : 'Está reservada.'}`}</div><button type="button" class="tirar" data-tira="${esc(f.id)}" aria-label="Tirar ${esc(f.nome)} da seleção">Tirar</button></li>`).join('')}</ul>`
    + (vai.length ? `<label for="s-regiao">Em qual parte do corpo?<select id="s-regiao"><option value="">${NSEI}</option>${REG.map(r => `<option ${extra.regiao === r.nome ? 'selected' : ''}>${esc(r.nome)}</option>`).join('')}</select></label>
      <label for="s-recado">Quer contar algo ao Gustavo? (opcional)<textarea id="s-recado" rows="3" maxlength="300">${esc(extra.recado)}</textarea></label>
      <button type="button" class="btn" id="rev-selecao">${vai.length === 1 ? 'Revisar pedido desta arte' : `Revisar pedido das ${vai.length} artes`}</button>` : ''));
  if (vai.length) {
    const monta = () => guarda.poe('gm-extra', extra);
    $('#s-regiao').addEventListener('change', e => { extra.regiao = e.target.value; monta() });
    $('#s-recado').addEventListener('input', e => { extra.recado = e.target.value; monta() });
    $('#rev-selecao').addEventListener('click', () => fecha($('#selecao'), () => revisa(msgSelecao(vai), 'selecao')));
  }
  pintaMinis(); pintaJunto(); pintaBarra();
};

/* ---------- Revisão: o texto visível, o copiado e o do link são sempre o mesmo ---------- */
const revisa = (m, de) => { origemRev = de; $('#rev-aviso').hidden = de !== 'simulador' || (!proprias.size && !foto); $('#rev-salva').hidden = de !== 'simulador' || !podeSalvar(); $('#rev-txt').textContent = m; $('#rev-zap').href = zap(m); abre('#revisao'); $('#t-rev').focus() };
const copia = async (id, botao) => {
  const el = $('#' + id);
  try { await navigator.clipboard.writeText(el.textContent); botao.textContent = 'Texto copiado' }
  catch { const r = document.createRange(); r.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r); botao.textContent = 'Texto selecionado, copie por aqui' }
  anuncia(botao.textContent); setTimeout(() => botao.textContent = 'Copiar texto', 2600);
};

/* ---------- Mural: sem nenhuma arte, a página fica só com trabalhos, simulador e criação ---------- */
$('#mural').hidden = !temMural; $$('[data-so-mural]').forEach(e => e.hidden = !temMural); $$('[data-sem-mural]').forEach(e => e.hidden = temMural);
let filtro = 'Todos', combina = null, tudo = false;
const temExemplo = C.flashes.some(f => f.exemplo), soExemplo = temExemplo && C.flashes.every(f => f.exemplo);
if (soExemplo) { $('#t-mural').textContent = 'Ideias para começar'; $('#mural-p').textContent = 'Desenhos de exemplo, que não são do Gustavo e não estão à venda. Teste no corpo ou use como ponto de partida para criar a sua.' }
const pintaMural = () => {
  const l = C.flashes.filter(f => (filtro === 'Todos' || f.estilo === filtro) && (!combina || combina.formatos.includes(f.formato)));
  $('#filtros').innerHTML = ['Todos', ...ESTILOS].map(e => `<button type="button" data-filtro="${e}" aria-pressed="${e === filtro}">${e}</button>`).join('')
    + (combina ? `<button type="button" data-limpa aria-pressed="true">Combina com ${esc(combina.nome.toLowerCase())}, limpar</button>` : '');
  if (l.filter(livre).length > 1) $('#filtros').innerHTML += '<button type="button" data-sorteia>Sortear uma</button>';
  $('#grade').innerHTML = l.map(f => `<li class="folha ${livre(f) ? '' : 'fora'}"><button type="button" class="arte" data-arte="${esc(f.id)}" aria-haspopup="dialog"><img src="${esc(f.imagem)}" alt="${esc(f.nome)}. ${esc(f.descricao)}" loading="lazy"></button>${livre(f) ? `<button type="button" class="guardar" data-guarda="${esc(f.id)}">${MARCA}</button>` : `<span class="selo">${feita(f) ? 'Já tatuada' : 'Reservada'}</span>`}<p><b>${esc(f.nome)}</b>${esc(cod(f))}${f.min ? `, ${esc(tam(f))}` : ''}</p></li>`).join('');
  $('#grade').classList.toggle('curta', !tudo && l.length > 6); $('#grade').classList.toggle('longa', !tudo && l.length > 10);
  $('#mais').hidden = tudo || l.length <= 6; $('#mais').textContent = `Ver as ${l.length} artes`;
  $('#vazio').hidden = !!l.length; $('#aviso').hidden = !temExemplo || soExemplo;
  $('#resultado').textContent = `${l.length} ${l.length === 1 ? 'arte' : 'artes'}`;
  pintaSelecao();
};
const X = '<button type="button" class="x" data-fecha aria-label="Fechar"></button>';
const abreFicha = (id, veioDoLink) => {
  const f = flash(id);
  const msg = livre(f) ? `Olá, Gustavo! Vi no seu site e quero um orçamento desta arte:\n\n${linha(f)}\n\nPode me passar o valor e as datas?${canal}`
    : `Olá, Gustavo! Vi no seu site que a arte ${f.id}, ${f.nome}, está reservada. Ela pode ser liberada?${canal}`;
  $('#ficha-c').innerHTML = `${X}<div class="ficha"><div class="arte"><img src="${esc(f.imagem)}" alt="${esc(f.descricao)}"></div><div><h2 id="ficha-t" tabindex="-1">${esc(f.nome)}</h2><p>${esc(f.descricao)}</p>
    <dl>${f.exemplo ? '' : `<dt>Código</dt><dd>${esc(f.id)}</dd>`}<dt>Estilo</dt><dd>${esc(f.estilo)}</dd><dt>Tamanho sugerido</dt><dd>${esc(tam(f))}</dd>${f.exemplo ? '<dt>Situação</dt><dd>Desenho de exemplo, não está à venda</dd>' : `<dt>Situação</dt><dd>${feita(f) ? 'Já tatuada' : livre(f) ? 'Disponível, a confirmar com o Gustavo' : 'Reservada'}</dd>`}</dl>
    ${f.exemplo ? `<button type="button" class="btn" data-testa="${esc(f.id)}">Experimentar no corpo</button><button type="button" class="btn vaz" data-parecida="${esc(f.estilo)}" data-ref="${esc(f.id)}">Criar uma nesse estilo</button><button type="button" class="btn vaz" data-guarda="${esc(f.id)}"></button>`
      : feita(f) ? `<p>Esta arte já foi feita.</p><button type="button" class="btn" data-parecida="${esc(f.estilo)}" data-ref="${esc(f.id)}">Criar uma nesse estilo</button>`
      : `<a class="btn" href="${esc(zap(msg))}" target="_blank" rel="noopener">${livre(f) ? 'Pedir orçamento da' : 'Perguntar sobre a'} ${esc(f.id)}</a><p>A conversa abre com ${livre(f) ? 'o código, o nome e o tamanho' : 'o código e o nome'} desta arte. Você lê antes de enviar.</p>`}
    ${livre(f) && !f.exemplo ? `<button type="button" class="btn vaz" data-guarda="${esc(f.id)}"></button><button type="button" class="btn vaz" data-testa="${esc(f.id)}">Experimentar no corpo</button>` : ''}</div></div>`;
  pintaSelecao(); veioDoLink && (noHist = true); abre('#ficha', f.id.toLowerCase()); veioDoLink && (noHist = false); $('#ficha').scrollTop = 0; $('#ficha-t').focus();
};

/* Link antigo de uma arte que não está mais no site. */
const abreSumida = () => {
  $('#ficha-c').innerHTML = `${X}<div class="ficha sumida"><div><h2 id="ficha-t" tabindex="-1">Esta arte não está no site</h2><p>O link é de um desenho que saiu do mural. Você pode ${temMural ? 'escolher outro ou ' : ''}contar a sua ideia para o Gustavo.</p><button type="button" class="btn" data-criar>Criar a minha</button>${temMural ? '<button type="button" class="btn vaz" data-mural>Ver o mural</button>' : ''}</div></div>`;
  noHist = true; abre('#ficha'); noHist = false; $('#ficha-t').focus();
};

/* ---------- Trabalhos feitos ---------- */
const feitos = C.trabalhos.filter(t => !t.exemplo && !t.redondo), capa = feitos.find(t => t.destaque) || feitos[0];
const abreFoto = id => {
  const t = feitos.find(t => t.id === id); if (!t) return;
  $('#ficha-c').innerHTML = `${X}<div class="ficha"><img src="${esc(t.foto)}" alt="Tatuagem feita pelo Gustavo: ${esc(t.titulo)}"><div><h2 id="ficha-t" tabindex="-1">${esc(t.titulo)}</h2><p>${esc(t.descricao)}</p>${/^https:\/\//.test(t.link || '') ? `<a class="btn vaz" href="${esc(t.link)}" target="_blank" rel="noopener">Ver a publicação</a>` : ''}<button type="button" class="btn" data-parecida="${esc(t.estilo)}" data-ref="${esc(t.id)}">Criar uma nesse estilo</button></div></div>`;
  abre('#ficha'); $('#ficha').scrollTop = 0; $('#ficha-t').focus();
};
if (capa) {
  const im = $('#capa'); im.parentNode.dataset.ver = capa.id;
  if (capa.foto !== im.getAttribute('src')) { im.removeAttribute('srcset'); im.src = capa.foto; im.alt = `Ver de perto: ${capa.titulo}` }
}
$('#obras').innerHTML = feitos.filter(t => t !== capa).slice(0, 9).map(t => `<figure><button type="button" class="foto" data-ver="${esc(t.id)}"><img src="${esc(t.foto)}" loading="lazy" alt="Ver de perto: ${esc(t.titulo)}"></button><figcaption><b>${esc(t.titulo)}</b>${esc(t.descricao)}</figcaption></figure>`).join('');
const nObras = $$('#obras figure').length; $('#obras').className = `obras n${nObras}${nObras === 5 || nObras === 9 ? ' grande' : ''}${nObras > 6 ? ' curta' : ''}`;
$('#mais-obras').hidden = nObras <= 6; $('#mais-obras').textContent = `Ver os ${nObras} trabalhos`;
/* Do papel à pele: aparece sozinho quando houver um trabalho real com esboço e foto. */
const par = feitos.find(t => t.esboco);
if (par) {
  $('#papel').hidden = false;
  $('#compara').innerHTML = `<div class="lados"><img src="${esc(par.esboco)}" alt="Esboço: ${esc(par.titulo)}"><img src="${esc(par.foto)}" alt="Tatuagem pronta: ${esc(par.titulo)}"><i></i><input type="range" min="0" max="100" value="50" aria-label="Comparar esboço e tatuagem"></div>`;
  $('#compara input').addEventListener('input', e => e.target.parentNode.style.setProperty('--c', e.target.value + '%'));
}

/* ---------- Mapa do corpo ---------- */
const INTEIRO = [-42, -4, 84, 178];
let lado = 'esquerdo'; // sempre o lado do manequim, não o de quem olha
const sinalDe = p => p.reg?.e && (p.lado === 'esquerdo') !== (p.vista === 'frente') ? -1 : 1, sinal = () => sinalDe({reg, lado, vista});
const nomeReg = (p = {reg, lado}) => p.reg.nome + (p.reg.e ? `, lado ${p.lado}` : '');
/* Até três artes na pele. `at` é a que está em edição; região, lado e ângulo soltos abaixo são sempre os dela.
   Desenhos do cliente ficam só em `proprias`, na memória desta página. */
const LIMITE = 3, CHEIO = 'Já são três artes, contando as ocultas. Tire uma para juntar outra.';
let pecas = [], at = null, numero = 0, encerrado = false; const proprias = new Map();
const obra = id => proprias.get(id) || flash(id), atual = () => at && obra(at.arte);
const salva = () => { if (at) Object.assign(at, {reg, lado, vista, giro}) };
let reg = REG.find(r => r.id === 'antebraco'), vista = 'frente', caixa = INTEIRO, quadro = 0;
const razao = {};
const medida = f => { // proporção largura/altura do desenho, para saber quanto cabe na região
  if (razao[f.id]) return razao[f.id];
  const i = new Image(); i.onload = () => { razao[f.id] = i.naturalWidth / i.naturalHeight || 1; if (at?.arte === f.id) limita(true) }; i.src = f.imagem;
  return 1;
};
const poli = (z, k = 1) => z.map(([x, y]) => `${x * k},${y}`).join(' ');
const pintaCorpo = () => {
  if (T) return;
  const s = sinal();
  const det = vista === 'frente'
    ? 'M-13 31.5Q-6 34-2 32M13 31.5Q6 34 2 32M0 70v1.6M-12.6 46Q-7 50-1.6 46.6M12.6 46Q7 50 1.6 46.6M-11 124Q-8.6 126-6 124M11 124Q8.6 126 6 124'
    : 'M0 30V74M-11 36Q-5 42-6 52M11 36Q5 42 6 52M-14 88Q-7 92-1 88M14 88Q7 92 1 88M-11 124.6h5M11 124.6h-5';
  $('#silhueta').innerHTML = `<defs><clipPath id="pele"><path d="${contorno}"/></clipPath></defs><path d="${contorno}" fill="#fff"/><path d="${det}" fill="none" stroke="#121212" stroke-width=".35" opacity=".5" stroke-linecap="round"/>
    <g clip-path="url(#pele)">${REG.filter(r => r.v === vista).map(r => (r.e ? [1, -1] : [1]).map(k => `<polygon data-reg="${r.id}" data-k="${k}" class="zona ${reg === r && (!r.e || k === s) ? 'on' : ''}" points="${poli(r.z, k)}"/>`).join('')).join('')}
    ${pecas.filter(p => p.visivel && p.reg?.v === vista).map(p => { const k = sinalDe(p), x = p.reg.c[0] * k, y = p.reg.c[1]; return `<image href="${esc(obra(p.arte).imagem)}" x="${-p.tam / 2}" y="${-p.tam / 2}" width="${p.tam}" height="${p.tam}" opacity="${p.forca / 100}" transform="translate(${x} ${y}) rotate(${p.reg.r * k + p.giro}) scale(${p.eh} ${p.ev})" style="mix-blend-mode:multiply" pointer-events="none"/>` }).join('')}</g>`;
};
const enquadra = alvo => {
  if (T) return focaTres();
  cancelAnimationFrame(quadro);
  const de = caixa.slice(), t0 = performance.now(), svg = $('#silhueta');
  const poe = k => { caixa = de.map((v, i) => v + (alvo[i] - v) * k); svg.setAttribute('viewBox', caixa.join(' ')) };
  if (calmo.matches) return poe(1);
  const passo = t => { const k = Math.min(1, Math.max(0, (t - t0) / 480)); poe(1 - (1 - k) ** 3); if (k < 1) quadro = requestAnimationFrame(passo) };
  quadro = requestAnimationFrame(passo);
};
/* O controle nunca passa do que cabe na região, então a arte não aparece cortada. */
const limita = novo => {
  if (T) return aplicaTres(novo);
  salva(); const f = atual(), e = $('#escala'); if (!reg || !f) return pintaCorpo();
  const max = Math.max(4, Math.floor(Math.min(reg.max, reg.larg * .82 / Math.min(1, medida(f)))));
  const v = novo ? Math.min(max, f.min || 12) : Math.min(max, at.tam);
  e.max = max; e.value = at.tam = v; pintaTeste();
};
const pintaTeste = () => {
  const f = atual(), e = $('#escala'), t = +e.value; if (at) at.tam = t;
  pintaCorpo(); pintaPecas(); if (!f || !reg) return;
  $('#escala-n').textContent = `${f.nome}, maior lado:`; $('#escala-v').textContent = `${t} cm`;
  $('#cabe').textContent = f.min && +e.max < f.min ? `Aqui cabem até ${e.max} cm. O sugerido para esta arte é ${tam(f)}: uma área maior preserva os detalhes.` : `Aqui cabem até ${e.max} cm.`;
};
/* Uma linha por arte visível, na ordem da lista. Só texto: nunca nome de arquivo nem imagem. */
const msgCorpo = () => {
  const l = pecas.filter(p => p.visivel).map(p => ({...p, f: obra(p.arte)})), [p] = l, minhas = l.filter(p => p.f.propria).length;
  const virada = p => p.eh * p.ev < 0 ? ', espelhada' : p.eh < 0 ? ', de ponta-cabeça' : '';
  if (l.length === 1 && !minhas) return `Olá, Gustavo! Simulei no seu site e quero um orçamento ${alvo([p.f])}:\n\n${cita(p.f, virada(p))}\nRegião: ${p.reg ? nomeReg(p) : 'a combinar'}\nTamanho: cerca de ${p.tam} cm\n\nPode me passar o valor e as datas?${canal}`;
  return `Olá, Gustavo! Simulei no seu site e quero um orçamento ${alvo(l.map(p => p.f))}:\n\n${l.map((p, i) => `${l.length > 1 ? `${i + 1}. ` : ''}${cita(p.f, virada(p))}: ${p.reg ? nomeReg(p).toLowerCase() : 'região a combinar'}, cerca de ${p.tam} cm`).join('\n')}${minhas ? `\n\nVou anexar ${minhas > 1 ? 'os meus desenhos' : 'o meu desenho'} aqui na conversa.` : ''}\n\nPode me passar o valor e as datas?${canal}`;
};
const pintaRegiao = () => {
  $$('[data-vista]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === vista));
  $('#regioes').innerHTML = REG.filter(r => r.v === vista).map(r => `<label class="op"><input type="radio" name="regiao" value="${r.id}" ${r === reg ? 'checked' : ''}><span>${r.nome}</span></label>`).join('');
  const fr = $('#regioes'), on = fr.querySelector(':checked'); if (on) fr.scrollLeft = on.parentNode.offsetLeft - fr.offsetLeft - fr.clientWidth / 2 + 50;
  $('#lados').hidden = !reg?.e; $$('[data-lado]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lado === lado));
  $('#reg-n').textContent = reg ? nomeReg() : 'Escolha uma região'; $('#reg-t').textContent = reg ? reg.t : 'Toque na silhueta ou na lista.';
  $('#controles').hidden = !reg || !at; pintaPecas(); $('#inteiro').hidden = !reg; longe = false; $('#inteiro').textContent = 'Corpo inteiro'; $('#silhueta').classList.toggle('perto', !!reg);
  const n = reg ? C.flashes.filter(f => livre(f) && reg.formatos.includes(f.formato)).length : 0;
  $('#combina').hidden = !n; $('#combina').textContent = n === 1 ? 'Ver a arte que combina aqui' : `Ver as ${n} artes que combinam aqui`;
};
const escolhe = (id, novo) => {
  reg = REG.find(r => r.id === id) || null; if (reg) vista = reg.v;
  pintaRegiao(); limita(novo);
  if (!reg) return enquadra(INTEIRO);
  const j = Math.max(80, reg.j * 1.4), w = j * .62; // aproxima sem perder a noção de qual parte é
  enquadra([reg.c[0] * sinal() * .95 - w / 2, Math.min(174 - j, Math.max(-4, reg.c[1] - j / 2)), w, j]);
};

/* ---------- Manequim 3D: só é baixado quando a pessoa abre. Se falhar, a silhueta continua valendo ---------- */
let T = null, abrindo = null, longe = false, corpoK = 'a', tomI = 1, giro = 0, vez = 0, mexeuTam = false;
const marcados = new Set();
const marca = (ev, modo) => { const k = `gm-sim-${ev}-${modo}`; if (!marcados.has(k)) { marcados.add(k); guarda.poe(k, (+guarda.le(k, 0) || 0) + 1) } };
const roteiros = {};
const roteiro = (n, pasta = TRES.pasta) => roteiros[n] ??= new Promise((ok, no) => {
  const s = document.createElement('script'), fim = setTimeout(() => no(Error('demorou')), 30000);
  s.src = pasta + n; s.onload = () => { clearTimeout(fim); ok() }; s.onerror = () => { clearTimeout(fim); no(Error('não carregou ' + n)) }; document.head.append(s);
}).catch(e => { delete roteiros[n]; throw e });
const pegaCorpo = async k => { await roteiro('malha.js'); await roteiro(`corpo-${k}.js`); return window.MALHA3D.corpos[k] };
const focaTres = () => { if (!T) return; T.costas = vista === 'costas'; longe || !reg ? T.foca(null) : T.foca(reg.id, lado, reg.j) };
const desenhoDe = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = f.imagem });
const dizTamanho = (f, v, max) => {
  const e = $('#escala'); e.min = Math.min(3, max); e.max = max; e.value = v;
  $('#escala-n').textContent = `${f.nome}, maior lado:`; $('#escala-v').textContent = `${v} cm`;
  $('#cabe').textContent = f.min && max < f.min ? `Neste ponto cabem até ${max} cm. O sugerido para esta arte é ${tam(f)}: uma área maior preserva os detalhes.` : `Neste ponto cabem até ${max} cm, medidos sobre a pele do manequim.`;
};
const aplicaTres = async (novo, manter, p = at) => {
  salva(); const f = p && obra(p.arte), n = ++vez, t = T; if (!t || !f) return; p.vez = n;
  try { if (p.noMotor !== f.imagem) { const i = await desenhoDe(f); if (p.vez !== n || T !== t || !pecas.includes(p)) return; t.ativa(p.k); t.arte(i, !!f.propria); p.noMotor = f.imagem } }
  catch { t.ativa(at?.k || 0); if (p === at) $('#cabe').textContent = 'A imagem desta arte não abriu. Escolha outra ou chame o Gustavo pelo código.'; return }
  t.ativa(p.k); t.ajusta({esp: [p.eh, p.ev], forca: p.forca / 100, visivel: p.visivel});
  if (!p.reg) t.regiao('', '', 0, 0);
  else {
    const aqui = `${corpoK} ${p.reg.id} ${p.lado}`, max = manter || p.chave === aqui ? t.folga() : t.regiao(p.reg.id, p.lado, p.reg.max, p.giro * Math.PI / 180); p.chave = aqui;
    if (novo) mexeuTam = false;
    p.tam = Math.max(1, Math.min(max, novo ? f.min || 12 : p.tam)); if (p === at) dizTamanho(f, p.tam, max); t.tamanho(p.tam);
  }
  t.pilha(pecas.map(p => p.k)); if (at) t.ativa(at.k); pintaPecas();
};
const aplicaTodas = async novo => { for (const p of [...pecas]) if (p !== at) await aplicaTres(false, false, p); await aplicaTres(novo) };
const pintaModelo = () => {
  $('#corpos').innerHTML = TRES.corpos.map(([k, t]) => `<label class="op"><input type="radio" name="corpo3d" value="${k}" ${k === corpoK ? 'checked' : ''}><span>${t}</span></label>`).join('');
  $('#tons').innerHTML = TRES.tons.map(([t, c], i) => `<label class="op"><input type="radio" name="tom3d" value="${i}" ${i === tomI ? 'checked' : ''} aria-label="${t}"><span style="background:rgb(${c.map(v => Math.round(v * 255))})"></span></label>`).join('');
  $('#tom-n').textContent = TRES.tons[tomI][0].toLowerCase();
};
const modoTres = on => {
  $('#silhueta').toggleAttribute('hidden', on); for (const s of ['#palco', '#giros', '#dica3d', '#modelo', '#fecha3d', '#setas']) $(s).hidden = !on;
  $('#abre3d').hidden = on || !TRES?.ligado; $('.teste').classList.toggle('tres', on);
};
const fechaTres = (aviso, foco) => {
  const t = T; T = null; for (const p of pecas) p.noMotor = p.chave = ''; longe = false; t?.fim(); modoTres(false);
  const c = $('#tela3d'); c.replaceWith(c.cloneNode()); // um visor novo a cada abertura
  $('#escala').min = 3; $('#estado3d').textContent = aviso || ''; $('#abre3d').textContent = aviso ? 'Tentar o 3D de novo' : 'Ver no manequim 3D';
  pintaRegiao(); escolhe(reg?.id, false); if (foco) $('#abre3d').focus({preventScroll: true});
};
const abreTres = foco => {
  if (modoFoto) return Promise.resolve();
  if (!TRES?.ligado) return Promise.resolve(); if (T) return Promise.resolve(); if (abrindo) return abrindo;
  $('#abre3d').setAttribute('aria-disabled', 'true'); $('#abre3d').textContent = 'Carregando o manequim'; $('#estado3d').textContent = '';
  return abrindo = (async () => {
    try {
      const [c] = await Promise.all([pegaCorpo(corpoK), roteiro('motor.js')]);
      modoTres(true); pintaModelo();
      const m = window.MOTOR3D($('#tela3d'), {calmo: () => calmo.matches,
        aoTocar: (id, l, h) => { if (reg?.id === id && (!reg.e || l === lado)) { if (T.leva(h.tri, h.p)) aplicaTres(false, true); else naoCabe() } else { if (REG.find(r => r.id === id).e) lado = l; giro = 0; poeAngulo(); escolhe(id); marca('arte_aplicada', '3d') } },
        aoMover: (ok, fim) => { if (fim) aplicaTres(false, true); else if (!ok) naoCabe() },
        aoEscolher: k => ativa(pecas.find(p => p.k === k), true),
        aoPerder: () => fechaTres('O manequim 3D parou neste aparelho. Sua escolha continua na silhueta.')});
      try { m.corpo(corpoK, c) } catch (e) { m.fim(); throw e }
      T = m; T.tom(TRES.tons[tomI][1]); poeAngulo(); marca('simulador_aberto', '3d');
      pintaRegiao(); T.costas = vista === 'costas'; T.foca(null, '', 0, true); await aplicaTodas(!mexeuTam && pecas.length === 1); focaTres(); if (foco) $('#palco').focus({preventScroll: true});
    } catch (e) { fechaTres('O manequim 3D não abriu neste aparelho. A silhueta funciona do mesmo jeito.') }
    finally { abrindo = null; $('#abre3d').removeAttribute('aria-disabled'); if (T) $('#abre3d').textContent = 'Ver no manequim 3D' }
  })();
};
const naoCabe = () => $('#cabe').textContent = 'A arte não cabe inteira nesse ponto. Diminua o tamanho ou escolha outro lugar.';
const poeAngulo = () => { $('#angulo').value = giro; $('#angulo-v').textContent = `${giro}°` };
const trocaCorpo = async k => {
  const antes = corpoK, v = +$('#escala').value; corpoK = k;
  try { const c = await pegaCorpo(k); if (!T || corpoK !== k) return; T.corpo(k, c); await aplicaTodas(false); focaTres(); if (+$('#escala').value < v) $('#cabe').textContent = `Neste manequim cabem até ${$('#escala').max} cm aqui. O tamanho passou de ${v} para ${$('#escala').value} cm.` }
  catch { corpoK = antes; pintaModelo(); $('#cabe').textContent = 'O outro manequim não carregou. Tente de novo.' }
};
const camera = a => ({esq: () => T.gira360(-45), dir: () => T.gira360(45), mais: () => T.aproxima(.78), menos: () => T.aproxima(1.28), volta: () => T.volta()})[a]?.();
$('#palco').addEventListener('keydown', e => {
  const a = {ArrowLeft: 'esq', ArrowRight: 'dir', '+': 'mais', '=': 'mais', '-': 'menos', Home: 'volta'}[e.key]; if (a && T) { e.preventDefault(); camera(a) }
});
$('#angulo').addEventListener('input', e => { giro = +e.target.value; poeAngulo(); salva(); if (!T) return pintaCorpo(); if (!reg) return; const v = at.tam, max = T.gira(giro * Math.PI / 180), n = Math.min(v, max); dizTamanho(atual(), n, max); at.tam = n; T.tamanho(n) });

const pintaMinis = () => {
  const g = sel.map(flash).filter(livre), l = [...g, ...C.flashes.filter(f => livre(f) && !g.includes(f))]; // guardadas primeiro
  if (!at && !pecas.length && !encerrado && l.length) { nova((l.find(f => f.formato === 'vertical') || l[0]).id, reg).auto = true; var chegou = true }
  $('#minis').innerHTML = l.map(f => `<label class="op"><input type="radio" name="arte" value="${esc(f.id)}" ${f.id === at?.arte ? 'checked' : ''} aria-label="${esc(f.nome)}"><span><img src="${esc(f.imagem)}" alt=""></span></label>`).join('');
  const mi = $('#minis'), on = mi.querySelector(':checked'); if (on) mi.scrollLeft = on.parentNode.offsetLeft - mi.offsetLeft - mi.clientWidth / 2 + 32;
  $('#arte-agora').hidden = !at; $('#arte-agora b').textContent = at ? atual().nome : ''; $('#usa-sel').hidden = !guardadasFora().length; mi.parentNode.hidden = !l.length; { const vazio = !l.length && !pecas.length; $('#propria').classList.toggle('vaz', !vazio); $('#abre3d').classList.toggle('vaz', vazio) } $('#soma').hidden = !l.length || !pecas.length; $('#corpo').hidden = !l.length && !PROPRIA?.ligado; if (chegou) limita(true);
};

/* Guardadas que ainda não estão na pele. Usar a seleção soma até o limite e não apaga o que a pessoa já montou. */
const guardadasFora = () => sel.map(flash).filter(f => livre(f) && !pecas.some(p => p.arte === f.id));
const usaSelecao = () => {
  let n = 0;
  for (const f of guardadasFora()) {
    if (at?.auto) usaFlash(f.id); else if (cheio()) break; else { salva(); encerrado = false; nova(f.id, pecas.length ? livreAqui(f.formato) : reg || livreAqui(f.formato)) }
    pintaMinis(); escolhe(reg?.id || livreAqui(f.formato).id, true); n++;
  }
  if (n) { marca('arte_aplicada', T ? '3d' : '2d'); anuncia(n === 1 ? `${atual().nome} na pele.` : `${n} artes da sua seleção na pele.`) }
};

/* ---------- Artes na pele ---------- */
const nova = (id, r) => { const p = {k: ++numero, arte: id, reg: r, lado, vista: r?.v || vista, giro: 0, tam: 12, eh: 1, ev: 1, forca: 100, visivel: true, noMotor: '', chave: ''}; pecas.push(p); at = p; reg = r; vista = p.vista; giro = 0; poeAngulo(); return p };
const livreAqui = fmt => { const v = r => r.formatos.includes(fmt) && !pecas.some(p => p.reg === r); return REG.find(r => v(r) && r.v === vista) || REG.find(v) || REG.find(r => !pecas.some(p => p.reg === r)) };
const ativa = (p, semFoco) => {
  if (!p || p === at) return; salva(); at = p; ({reg, lado, giro} = p); vista = p.reg?.v || p.vista; poeAngulo(); T?.ativa(p.k); $('#escala').max = 100; $('#escala').value = p.tam;
  pintaMinis(); pintaRegiao(); semFoco && T ? aplicaTres(false, true) : escolhe(reg?.id);
};
const cheio = () => { const c = pecas.length >= LIMITE; $('#pecas-aviso').textContent = c ? CHEIO : ''; if (c) anuncia(CHEIO); return c };
const usaFlash = id => { // troca o flash em edição; sobre um desenho do cliente, soma em vez de trocar
  const f = flash(id); encerrado = false;
  if (at && !proprias.has(at.arte)) { at.arte = id; at.auto = false; return true }
  if (cheio()) return false; nova(id, pecas.length ? livreAqui(f.formato) : reg); return true;
};
const tira = p => {
  const i = pecas.indexOf(p), o = proprias.get(p.arte); pecas.splice(i, 1); if (o) { M2?.esquece(o.imagem); URL.revokeObjectURL(o.imagem); o.sessao = null; proprias.delete(p.arte); delete razao[p.arte] }
  const alvo = pecas[Math.min(i, pecas.length - 1)] || null; $('#pecas-aviso').textContent = '';
  if (p === at) { at = null; if (alvo) ativa(alvo); else { encerrado = true; T?.ativa(0); pintaMinis(); pintaRegiao(); pintaCorpo() } }
  T?.pilha(pecas.map(p => p.k)); pintaMinis(); pintaRegiao(); if (!T) pintaCorpo(); anuncia(pecas.length ? `Arte retirada. Restam ${pecas.length}.` : 'Nenhuma arte na pele.');
};
const pintaPecas = () => {
  const vis = pecas.filter(p => p.visivel), mostra = pecas.length > 1 || proprias.size > 0, foco = document.activeElement?.name === 'peca';
  $('#pecas').hidden = !mostra; $('#pecas-n').textContent = `Artes na pele, ${pecas.length} de ${LIMITE}`;
  $('#pecas-l').innerHTML = pecas.map(p => { const f = obra(p.arte); return `<label class="peca ${p.visivel ? '' : 'oculta'}"><input type="radio" name="peca" value="${p.k}" ${p === at ? 'checked' : ''}><img src="${esc(f.imagem)}" alt=""><span><b>${esc(f.nome)}</b>${p.visivel ? esc(naFoto() ? ondeFoto(p) : p.reg ? `${nomeReg(p)}, ${p.tam} cm` : 'Escolha uma região') : 'Oculta, fora do pedido'}</span></label>` }).join('');
  if (foco) $('[name=peca]:checked')?.focus({preventScroll: true});
  if (at) {
    const i = pecas.indexOf(at); $('[data-peca=ver]').textContent = at.visivel ? 'Ocultar' : 'Mostrar'; $('[data-peca=edita]').hidden = !proprias.has(at.arte);
    for (const [k, fora] of [['sobe', i === pecas.length - 1], ['desce', !i]]) { $(`[data-peca=${k}]`).hidden = pecas.length < 2; $(`[data-peca=${k}]`).setAttribute('aria-disabled', fora) }
    $('[data-peca=eh]').setAttribute('aria-pressed', at.eh < 0); $('[data-peca=ev]').setAttribute('aria-pressed', at.ev < 0); $('#tinta').value = at.forca; $('#tinta-v').textContent = at.forca + '%';
  }
  $('#encerrar').hidden = !proprias.size && !foto; $('#rev-corpo').hidden = !vis.length || (!naFoto() && vis.length === 1 && !vis[0].reg); $('#salva').hidden = !podeSalvar(); pintaFoto(); $('#sem-arte').hidden = !!vis.length; pintaBarra();
  $('#sem-arte span').textContent = pecas.length ? 'Todas as artes estão ocultas.' : 'Nenhuma arte na pele agora.';
};
const mexePeca = a => {
  if (!at) return; const i = pecas.indexOf(at), troca = j => { [pecas[i], pecas[j]] = [pecas[j], pecas[i]]; T?.pilha(pecas.map(p => p.k)); anuncia(`${atual().nome}: posição ${j + 1} de ${pecas.length}.`) };
  if (a === 'tira') { tira(at); ($('[name=peca]:checked') || $('#propria')).focus({preventScroll: true}); return }
  if (a === 'edita') return abreEditor(null, at);
  if (a === 'ver') at.visivel = !at.visivel; else if (a === 'sobe') troca(i + 1); else if (a === 'desce') troca(i - 1);
  else if (a === 'eh' || a === 'ev') at[a] *= -1; else if (a === 'zera') { Object.assign(at, {eh: 1, ev: 1, forca: 100, chave: ''}); giro = 0; poeAngulo(); return limita(true) }
  T ? aplicaTres(false, true) : pintaCorpo(); pintaPecas();
};

/* ---------- Minha arte: o desenho do cliente é aberto, recortado e limpo no próprio aparelho ---------- */
let abrindoArte = false;
const erroArte = t => { $('#propria-erro').hidden = !t; $('#propria-erro span').textContent = t || '' };
const abreEditor = async (arquivo, p) => {
  if (abrindoArte) return; abrindoArte = true; erroArte(''); const bt = $('#propria'), nome = bt.textContent; if (arquivo) bt.textContent = 'Abrindo o desenho';
  try {
    await roteiro('editor.js', PROPRIA.pasta); const M = window.MINHA_ARTE, o = p && proprias.get(p.arte), sessao = o ? o.sessao : await M.le(arquivo);
    const r = await M.edita(sessao, {dlg: $('#editor'), abre: () => abre('#editor'), fecha}); if (!r) return;
    if (p) { if (!pecas.includes(p)) return URL.revokeObjectURL(r.url); M2?.esquece(o.imagem); URL.revokeObjectURL(o.imagem); o.imagem = r.url; razao[o.id] = r.razao; ativa(p); T ? aplicaTres(false, true) : limita(false) }
    else {
      let n = 1; while (proprias.has('propria-' + n)) n++; const id = 'propria-' + n, fmt = r.razao > 1.3 ? 'horizontal' : r.razao < .77 ? 'vertical' : 'compacta';
      proprias.set(id, {id, nome: 'Arte pessoal ' + n, propria: true, imagem: r.url, sessao: r.sessao}); razao[id] = r.razao; encerrado = false;
      if (pecas.length === 1 && at?.auto) { at.arte = id; at.auto = false } else { salva(); nova(id, pecas.length ? livreAqui(fmt) : reg || livreAqui(fmt)) }
      marca('arte_aplicada', T ? '3d' : '2d'); pintaMinis(); escolhe(reg?.id || livreAqui(fmt).id, true); if (!T && !modoFoto) abreTres(); anuncia(`Arte pessoal ${n} na pele.`);
    }
    pintaPecas(); setTimeout(() => { vaiPara(modoFoto ? '#modos' : '.teste figure'); $('[name=peca]:checked')?.focus({preventScroll: true}) }, 120);
  } catch (e) { erroArte(e?.claro ? e.message : 'O editor não abriu neste aparelho. Tente de novo ou mande o desenho direto na conversa.') }
  finally { abrindoArte = false; bt.textContent = nome }
};
const pedeArquivo = () => { if (!cheio()) $('#arquivo').click() };
const encerra = () => { for (const p of [...pecas]) { const o = proprias.get(p.arte); if (o) { URL.revokeObjectURL(o.imagem); o.sessao = null; delete razao[o.id] } } largaFoto(); proprias.clear(); pecas = []; at = null; encerrado = true; $('#arquivo').value = ''; $('#rev-txt').textContent = ''; $('#rev-zap').href = zap('Olá, Gustavo!'); erroArte(''); $('#pecas-aviso').textContent = ''; T?.ativa(0); T?.pilha([]); pintaMinis(); pintaRegiao(); pintaCorpo() };
$('#arquivo').addEventListener('change', e => { const a = e.target.files[0]; if (a) abreEditor(a); setTimeout(() => e.target.value = '', 0) });
$('#tinta').addEventListener('input', e => { if (!at) return; at.forca = +e.target.value; $('#tinta-v').textContent = at.forca + '%'; T ? T.ajusta({forca: at.forca / 100}) : pintaCorpo() });
/* Sair da página apaga os desenhos, inclusive da cópia que o botão Voltar traria de volta. */
addEventListener('pagehide', () => { if (proprias.size || foto) encerra(); for (const d of ['#editor', '#salvar']) if ($(d).open) $(d).close() });
$('#propria').hidden = !PROPRIA?.ligado; $('#sem-arte [data-propria]').hidden = !PROPRIA?.ligado; $('#propria-dica').hidden = !PROPRIA?.ligado;
$('#propria-zap').href = $('#propria-direto').href = zap('Olá, Gustavo! Vim pelo seu site. Tenho um desenho meu e quero um orçamento. Vou anexar a imagem aqui na conversa.' + canal);

/* ---------- Minha foto: montagem manual sobre a foto do cliente, só na memória ---------- */
let modoFoto = false, foto = null, M2 = null, abrindoFoto = false, depoisDaFoto = '', imagemSalva = null;
const naFoto = () => modoFoto && !!foto, podeSalvar = () => pecas.some(p => p.visivel) && (modoFoto ? !!foto : !!T);
const f0 = () => ({x: 0, y: 0, w: 0, giro: 0, curva: 0, forca: 100, eh: 1, ev: 1, mistura: true, reg: '', lado: '', cm: '', mexeu: false});
const regFoto = p => REG.find(r => r.id === p.f?.reg), ondeFoto = p => { const r = regFoto(p); return `${r ? r.nome + (r.e && p.f.lado ? `, lado ${p.f.lado}` : '') : 'Região a combinar'}, ${p.f?.cm ? p.f.cm + ' cm' : 'tamanho a combinar'}` };
const erroFoto = t => $('#foto-erro').textContent = t || '';
const pintaFoto = () => {
  if (!modoFoto) return; const on = !!foto, p = at; for (const p of pecas) p.f ??= f0();
  $('#foto-intro').hidden = on; for (const s of ['#foto-mesa', '#foto-vista', '#foto-dica', '#foto-acoes']) $(s).hidden = !on; $('#foto-ajuste').hidden = !on || !p; if (!on) return;
  $('[data-foto=antes]').setAttribute('aria-pressed', M2.antes); M2.pede(); if (!p) return; if (p.visivel && !p.f.w) M2.centra(p);
  const f = p.f, v = (id, n, t) => { if (document.activeElement !== $(id) || +$(id).value !== n) $(id).value = n; $(id + '-v').textContent = t };
  $('#foto-n').textContent = atual().nome; const t = Math.round(f.w / M2.lado() * 100); v('#f-tam', t, t + '%'); v('#f-giro', f.giro, f.giro + '°'); v('#f-curva', f.curva, f.curva + '%'); v('#f-forca', f.forca, f.forca + '%');
  $('#f-mistura').checked = f.mistura; $('[data-foto=eh]').setAttribute('aria-pressed', f.eh < 0); $('[data-foto=ev]').setAttribute('aria-pressed', f.ev < 0); $('#f-reg').value = f.reg; $('#f-lado').value = f.lado; $('#f-lado-l').hidden = !regFoto(p)?.e; if (document.activeElement !== $('#f-cm')) $('#f-cm').value = f.cm;
};
const mudaModo = (on, foco) => {
  modoFoto = on && !!FOTO?.ligado; $('.teste').classList.toggle('com-foto', modoFoto); $$('#modos [data-modo]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.modo === 'foto') === modoFoto)); erroFoto('');
  if (modoFoto) marca('simulador_aberto', 'foto'); pintaPecas(); if (!modoFoto) T ? T.pede() : pintaCorpo(); if (foco) $(`#modos [data-modo=${modoFoto ? 'foto' : 'corpo'}]`).focus({preventScroll: true});
};
const largaFoto = () => { if (foto) foto.sessao = null; foto = null; M2?.fim(); M2 = null; for (const p of pecas) p.f = null; $('#arquivo-foto').value = ''; erroFoto(''); soltaImagem() };
const apagaFoto = () => { largaFoto(); pintaPecas(); anuncia('Foto apagada do site.'); setTimeout(() => $('[data-foto=escolhe]').focus({preventScroll: true}), 90) };
const abreFotoCorpo = async arquivo => {
  if (abrindoFoto) return; abrindoFoto = true; erroFoto(''); const bt = $('[data-foto=escolhe]'), nome = bt.textContent; if (arquivo) bt.textContent = 'Abrindo a foto';
  try {
    await Promise.all([roteiro('editor.js', PROPRIA.pasta), roteiro('foto.js', FOTO.pasta)]); const M = window.MINHA_ARTE, sessao = arquivo ? await M.le(arquivo) : foto.sessao, de = {quartos: sessao.quartos, fino: sessao.fino, corte: sessao.corte && {...sessao.corte}};
    const r = await M.edita(sessao, {dlg: $('#editor'), abre: () => abre('#editor'), fecha, foto: true}); if (!r) return;
    M2 ??= window.MINHA_FOTO({mesa: $('#foto-mesa'), tela: $('#foto-c'), caixa: $('#foto-caixa'), pecas: () => pecas, ativa: () => at, obra, aoEscolher: p => ativa(p, true), aoMudar: pintaPecas});
    if (arquivo) for (const p of pecas) { p.f ??= f0(); p.f.w = 0; p.f.mexeu = false } else M2.remapeia(de, r.sessao);
    foto = {sessao: r.sessao}; M2.foto(r.tela); pintaPecas(); if (arquivo) marca('arte_aplicada', 'foto'); anuncia('Foto pronta. Arraste a arte até o lugar certo.'); setTimeout(() => { vaiPara(modoFoto ? '#modos' : '.teste figure'); $('#foto-mesa').focus({preventScroll: true}) }, 120);
  } catch (e) { erroFoto(e?.claro ? e.message.replace(/ do desenho/g, ' da foto').replace(/o desenho/g, 'a foto') : 'A foto não abriu neste aparelho. Tente outra ou continue no manequim.') }
  finally { abrindoFoto = false; bt.textContent = nome }
};
const mexeFoto = a => {
  if (a === 'escolhe') return $('#arquivo-foto').click(); if (!foto) return;
  if (a === 'recorta') return abreFotoCorpo();
  if (a === 'troca' || a === 'apaga') { if (!pecas.some(p => p.f?.mexeu)) return a === 'troca' ? $('#arquivo-foto').click() : apagaFoto(); depoisDaFoto = a; $('#t-muda').textContent = a === 'troca' ? 'Trocar a foto?' : 'Apagar a foto?'; $('#muda-sim').textContent = a === 'troca' ? 'Escolher outra' : 'Apagar'; abre('#muda-foto'); return $('#t-muda').focus() }
  if (a === 'antes') { M2.antes = !M2.antes; anuncia(M2.antes ? 'Foto sem a arte.' : 'Foto com a arte.') } else if (a === 'mais') M2.aproxima(1.35); else if (a === 'menos') M2.aproxima(1 / 1.35); else if (a === 'inteira') M2.inteira();
  else if (at) { const f = at.f; if (a === 'eh' || a === 'ev') { f[a] *= -1; f.mexeu = true } else if (a === 'zera') { Object.assign(f, {giro: 0, curva: 0, forca: 100, eh: 1, ev: 1, mistura: true}); M2.centra(at) } else M2.empurra(...a.split(',').map(Number)) }
  pintaPecas();
};
const msgFoto = () => {
  const l = pecas.filter(p => p.visivel).map(p => ({...p, f: obra(p.arte), g: p.f, onde: ondeFoto(p)})), minhas = l.filter(p => p.f.propria).length, virada = g => g.eh * g.ev < 0 ? ', espelhada' : g.eh < 0 ? ', de ponta-cabeça' : '';
  return `Olá, Gustavo! Montei no seu site, em cima de uma foto minha, e quero um orçamento ${alvo(l.map(p => p.f))}:\n\n${l.map((p, i) => `${l.length > 1 ? `${i + 1}. ` : ''}${cita(p.f, virada(p.g))}: ${p.onde.toLowerCase()}`).join('\n')}${minhas ? `\n\nVou anexar ${minhas > 1 ? 'os meus desenhos' : 'o meu desenho'} aqui na conversa.` : ''}\n\nPode me passar o valor e as datas?${canal}`;
};
/* Imagem final: só o recorte e as artes visíveis, sem controles e sem dados do arquivo de origem. */
const soltaImagem = () => { if (!imagemSalva) return; const u = imagemSalva.url; imagemSalva = null; $('#salvar-i').removeAttribute('src'); $('#salvar-b').removeAttribute('href'); setTimeout(() => URL.revokeObjectURL(u), 1500) };
const salvaImagem = async () => {
  try {
    let c; if (naFoto()) c = await M2.exporta(); else { const t = T.retrato(); c = document.createElement('canvas'); c.width = t.width; c.height = t.height; const x = c.getContext('2d'), g = x.createRadialGradient(c.width / 2, c.height * .42, 0, c.width / 2, c.height * .42, c.height * .7); g.addColorStop(0, '#2e2e2e'); g.addColorStop(1, '#121212'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.drawImage(t, 0, 0) }
    const x = c.getContext('2d'), k = Math.max(11, Math.round(Math.min(c.width, c.height) * .028)); x.font = `600 ${k}px Familjen, system-ui, sans-serif`; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.lineJoin = 'round'; x.lineWidth = k * .28; x.strokeStyle = '#121212b3'; x.fillStyle = '#fff'; for (const m of ['strokeText', 'fillText']) x[m]('Simulação, Marttins Ink', c.width - k * .8, c.height - k * .6);
    const b = await new Promise(ok => c.toBlob(ok, 'image/png')); c.width = 0; if (!b) throw 0;
    soltaImagem(); const arq = new File([b], 'simulacao-tatuagem.png', {type: 'image/png'}); imagemSalva = {url: URL.createObjectURL(b), arq}; $('#salvar-i').src = $('#salvar-b').href = imagemSalva.url; $('#salvar-e').textContent = '';
    let pode = false; try { pode = !!navigator.canShare?.({files: [arq]}) } catch {} $('#salvar-c').hidden = !pode; abre('#salvar'); $('#t-salvar').focus();
  } catch { const t = 'A imagem não foi gerada. A montagem continua aqui, tente de novo.'; modoFoto ? erroFoto(t) : $('#estado3d').textContent = t; anuncia(t) }
};
const compartilha = async () => { try { await navigator.share({files: [imagemSalva.arq]}) } catch (e) { if (e?.name !== 'AbortError') $('#salvar-e').textContent = 'Este aparelho não abriu o compartilhamento. Use Salvar imagem e anexe o arquivo.' } };
$('#salvar').addEventListener('close', soltaImagem);
$('#arquivo-foto').addEventListener('change', e => { const a = e.target.files[0]; if (a) abreFotoCorpo(a); setTimeout(() => e.target.value = '', 0) });
$('#f-reg').innerHTML = `<option value="">A combinar</option>${REG.map(r => `<option value="${r.id}">${r.nome}</option>`).join('')}`;
$('#foto-ajuste').addEventListener('input', e => { if (!at?.f || !foto) return; const f = at.f, t = e.target, v = +t.value;
  if (t.id === 'f-tam') f.w = M2.lado() * v / 100; else if (t.id === 'f-giro') f.giro = v; else if (t.id === 'f-curva') f.curva = v; else if (t.id === 'f-forca') f.forca = v; else if (t.id === 'f-mistura') f.mistura = t.checked; else if (t.id === 'f-reg') { f.reg = t.value; if (!regFoto(at)?.e) f.lado = '' } else if (t.id === 'f-lado') f.lado = t.value; else if (t.id === 'f-cm') f.cm = v >= 1 && v <= 60 ? Math.round(v) : '';
  if (!['f-reg', 'f-lado', 'f-cm'].includes(t.id)) f.mexeu = true; pintaPecas() });
$('#modos').hidden = !FOTO?.ligado;

/* ---------- Criar minha tattoo ---------- */
const PASSOS = [['estilo','Estilo'],['regiao','Região'],['tamanho','Tamanho'],['ideia','Ideia'],['revisar','Revisar']];
const OPC = {estilo: [...ESTILOS, NSEI], regiao: [...REG.map(r => r.nome), NSEI], tamanho: ['Até 5 cm','De 5 a 10 cm','De 10 a 20 cm','Maior que 20 cm','Fechamento', NSEI]};
const VAZIA = {estilo: '', regiao: '', tamanho: '', ideia: '', ref: '', comRef: true};
let passo = 0, b = texto(VAZIA, guarda.le('gm-ideia', {})), apagada = null;
if (b.ref && !feitos.some(t => t.id === b.ref) && !flash(b.ref)) { b.ref = ''; guarda.poe('gm-ideia', b) } // referência que saiu do site
const guardaIdeia = () => { apagada = null; guarda.poe('gm-ideia', b); pintaRascunho() };
const pintaRascunho = () => {
  const tem = ['estilo', 'regiao', 'tamanho', 'ideia', 'ref'].some(k => b[k]); $('#rascunho').hidden = !tem && !apagada;
  $('#rascunho span').textContent = tem ? 'Suas respostas ficam salvas só neste navegador.' : 'Rascunho apagado.'; $('#limpa-rascunho').textContent = tem ? 'Limpar meu rascunho' : 'Desfazer';
};
const limpaRascunho = () => {
  if (apagada) { b = apagada; guardaIdeia(); anuncia('Rascunho de volta.') }
  else { apagada = b; b = {...VAZIA}; try { localStorage.removeItem('gm-ideia') } catch {} $('#junto').checked = false; anuncia('Rascunho apagado.') }
  $('#ideia').value = b.ideia; $('#previa').textContent = ''; $('#zap-ideia').href = zap('Olá, Gustavo!'); pintaOpc(); mostra(0); pintaRascunho(); $('#limpa-rascunho').focus({preventScroll: true});
};
/* Limpeza única: texto, seleção, contagens e imagens. Não tem desfazer e recarregar não traz nada de volta. */
const apagaTudo = () => {
  encerra(); sel = []; sairam = 0; extra = {regiao: '', recado: ''}; b = {...VAZIA}; apagada = null; mexeuCorpo = false; encerrado = false; marcados.clear();
  try { for (const k of Object.keys(localStorage)) if (/^gm-(selecao|extra|ideia|cliques-|sim-)/.test(k)) localStorage.removeItem(k) } catch {}
  $('#junto').checked = false; $('#ideia').value = ''; $('#previa').textContent = ''; $('#zap-ideia').href = zap('Olá, Gustavo!');
  if (modoFoto) mudaModo(false); pintaOpc(); mostra(0); pintaRascunho(); pintaSelecao(); escolhe(reg?.id || 'antebraco', true);
};
/* Referência: a foto ou o desenho de onde a pessoa veio. Só entra na mensagem se ela deixar marcado. */
const referencia = () => { const t = feitos.find(t => t.id === b.ref), f = !t && flash(b.ref); return t ? {nome: t.titulo, texto: `${t.titulo}, trabalho da sua galeria${/^https:\/\//.test(t.link || '') ? `, ${t.link}` : ''}`} : f ? {nome: f.nome, texto: cita(f)} : null };
const pintaRef = () => { const r = referencia(); $('#ref-l').hidden = !r; $('#ref').checked = !!r && b.comRef; if (r) $('#ref-l span').textContent = `Incluir esta referência: ${r.nome}` };
const pintaOpc = () => { for (const k in OPC) $(`#b-${k}`).innerHTML = OPC[k].map(o => `<label class="op"><input type="radio" name="b-${k}" value="${esc(o)}" ${b[k] === o ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('') };
$('#ideia').value = b.ideia;
const refs = () => sel.map(flash).filter(f => !feita(f) && !(b.comRef && f.id === b.ref));
const pintaJunto = () => {
  const n = refs().length; $('#junto-l').hidden = !n; if (!n) $('#junto').checked = false;
  $('#junto-l span').textContent = n === 1 ? 'Citar a arte que guardei como referência' : `Citar as ${n} artes que guardei como referência`;
};
const msgIdeia = () => {
  const r = $('#junto').checked ? refs() : [], v = b.comRef && referencia();
  return `Olá, Gustavo! Vim pelo seu site e quero criar uma tattoo:\n\nEstilo: ${b.estilo}\nRegião: ${b.regiao}\nTamanho: ${b.tamanho}\nIdeia: ${b.ideia.trim()}${v ? `\nReferência: ${v.texto}` : ''}${r.length ? `\nReferências do mural: ${r.map(f => f.exemplo ? `${f.nome} (exemplo)` : `${f.id}, ${f.nome}`).join('; ')}` : ''}\n\nPode me passar um orçamento?${canal}`;
};
const mostra = (n, foco) => {
  passo = n; pintaRef(); pintaJunto(); pintaBarra(); $('#erro').textContent = ''; $('#ideia').removeAttribute('aria-invalid');
  $('#passos').innerHTML = PASSOS.map(([, t], i) => `<li ${i === n ? 'aria-current="step"' : i < n ? 'class="ok"' : ''}>${t}</li>`).join('');
  $$('[data-passo]').forEach(e => e.hidden = e.dataset.passo !== PASSOS[n][0]);
  $('#voltar').hidden = !n; $('#continuar').hidden = n === 4; $('#zap-ideia').hidden = n !== 4;
  if (n === 4) { $('#previa').textContent = msgIdeia(); $('#zap-ideia').href = zap(msgIdeia()) }
  if (foco) $(`[data-passo=${PASSOS[n][0]}] :is(legend,h3)`).focus();
};
const avanca = () => {
  const k = PASSOS[passo][0];
  if (b[k].trim()) return mostra(passo + 1, true);
  $('#erro').textContent = k === 'ideia' ? 'Escreva pelo menos uma frase sobre a ideia.' : `Escolha uma opção para continuar. Pode ser “${NSEI}”.`;
  if (k === 'ideia') { $('#ideia').setAttribute('aria-invalid', 'true'); $('#ideia').focus() }
};
$('#briefing').addEventListener('submit', e => { e.preventDefault(); if (passo < 4) avanca() });
$('#voltar').addEventListener('click', () => mostra(passo - 1, true));
$('#ideia').addEventListener('input', e => { b.ideia = e.target.value; guardaIdeia() });
$('#ref').addEventListener('change', e => { b.comRef = e.target.checked; guardaIdeia(); pintaJunto() });

/* ---------- Barra do celular: um só botão vermelho, sempre com o que a pessoa já montou ---------- */
const naTela = {briefing: false, corpo: false}; let mexeuCorpo = false;
const pintaBarra = () => {
  const n = sel.length, simula = naTela.corpo && mexeuCorpo && !$('#rev-corpo').hidden, acao = simula ? 'corpo' : passo ? 'ideia' : n ? 'selecao' : '';
  $('#barra').hidden = naTela.briefing && passo > 0; // o formulário já tem o próprio botão
  $('#b-criar').hidden = !!acao; $('#b-zap').hidden = !!acao; $('#b-acao').hidden = !acao; $('#b-sel').hidden = !acao || acao === 'selecao' || !n; $('#b-duvida').hidden = !acao || !$('#b-sel').hidden;
  $('#b-acao').dataset.acao = acao; $('#b-acao').textContent = {corpo: 'Revisar pedido', ideia: passo === 4 ? 'Revisar meu pedido' : 'Continuar meu pedido', selecao: `Revisar seleção (${n})`}[acao] || '';
};
if ('IntersectionObserver' in window) for (const [k, el, m] of [['briefing', '#briefing', '-56px 0px -72px 0px'], ['corpo', '.teste', '-45% 0px -25% 0px']])
  new IntersectionObserver(l => { naTela[k] = l.at(-1).isIntersecting; pintaBarra() }, {rootMargin: m}).observe($(el));
for (const ev of ['click', 'input']) $('.teste').addEventListener(ev, e => { if (!mexeuCorpo && e.target.closest('button,input,select,.zona,#palco')) { mexeuCorpo = true; pintaBarra() } });

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const a = s => e.target.closest(s); let x;
  if (x = a('a[href*="wa.me"]')) return conta(x.id === 'rev-zap' ? origemRev : x.id === 'zap-ideia' ? 'formulario' : x.closest('#ficha') ? 'arte' : x.closest('.pe') ? 'rodape' : 'direto');
  if (x = a('[data-guarda]')) alterna(x.dataset.guarda);
  else if (x = a('[data-arte]')) abreFicha(x.dataset.arte);
  else if (x = a('[data-ver]')) abreFoto(x.dataset.ver);
  else if (x = a('#b-acao')) { const k = x.dataset.acao; if (k === 'corpo') $('#rev-corpo').click(); else if (k === 'ideia') { vaiPara('#briefing'); $(`[data-passo=${PASSOS[passo][0]}] :is(legend,h3)`).focus({preventScroll: true}) } else { abre('#selecao'); $('#t-selecao').focus() } }
  else if (a('#limpa-rascunho')) limpaRascunho();
  else if (a('#usa-sel')) usaSelecao();
  else if (a('#mais-obras')) { const n = $('#obras figure:nth-child(6) button'); $('#obras').classList.remove('curta'); $('#mais-obras').hidden = true; n?.focus({preventScroll: true}) }
  else if (a('[data-selecao]')) { abre('#selecao'); $('#t-selecao').focus() }
  else if (x = a('[data-tira]')) { alterna(x.dataset.tira); ($('.tirar') || $('#t-selecao')).focus() }
  else if (x = a('[data-fecha]')) fecha(x.closest('dialog'));
  else if (a('[data-criar]')) fecha($('#ficha'), () => { vaiPara('#criar'); $(`[data-passo=${PASSOS[passo][0]}] :is(legend,h3)`).focus({preventScroll: true}) });
  else if (a('#apaga-tudo')) { abre('#apagar'); $('#t-apagar').focus() }
  else if (a('#apaga-sim')) { apagaTudo(); fecha($('#apagar'), () => { anuncia('Pronto. Pedido, seleção e imagens apagados deste site.'); $('#apaga-ok').textContent = 'Tudo apagado deste navegador.'; $('#apaga-tudo').focus({preventScroll: true}) }) }
  else if (x = a('[data-mural]')) fecha(x.closest('dialog'), () => vaiPara('#mural'));
  else if (x = a('[data-filtro]')) { filtro = x.dataset.filtro; pintaMural(); $(`[data-filtro="${filtro}"]`).focus() }
  else if (a('[data-limpa]')) { combina = null; pintaMural(); $('[data-filtro]').focus() }
  else if (a('#mais')) { const n = $$('.folha').find(e => !e.offsetParent); tudo = true; $('#grade').classList.remove('curta', 'longa'); $('#mais').hidden = true; n?.querySelector('button').focus() }
  else if (x = a('[data-reg]')) { const r = REG.find(r => r.id === x.dataset.reg); if (r.e) lado = (x.dataset.k === '1') === (r.v === 'frente') ? 'esquerdo' : 'direito'; escolhe(r.id) }
  else if (x = a('[data-lado]')) { lado = x.dataset.lado; escolhe(reg.id) }
  else if (a('#propria, [data-propria]')) pedeArquivo();
  else if (x = a('[data-peca]')) { if (x.getAttribute('aria-disabled') !== 'true') mexePeca(x.dataset.peca) }
  else if (a('#soma')) { if (!cheio()) { const usados = pecas.map(p => p.arte), f = [...sel.map(flash), ...C.flashes].find(f => livre(f) && !usados.includes(f.id)); if (f) { salva(); if (at) at.auto = false; nova(f.id, livreAqui(f.formato)); pintaMinis(); escolhe(reg.id, true); anuncia(`${f.nome} entrou na pele. Troque o desenho na lista.`) } } }
  else if (x = a('[data-modo]')) mudaModo(x.dataset.modo === 'foto', true);
  else if (x = a('[data-foto]')) mexeFoto(x.dataset.foto);
  else if (a('#muda-sim')) { const f = depoisDaFoto; if (f === 'troca') { fecha($('#muda-foto')); $('#arquivo-foto').click() } else { fecha($('#muda-foto')); apagaFoto() } }
  else if (a('#salva')) salvaImagem();
  else if (a('#rev-salva')) fecha($('#revisao'), salvaImagem);
  else if (a('#salvar-c')) compartilha();
  else if (a('#encerrar')) { abre('#limpar'); $('#t-limpar').focus() }
  else if (a('#limpa-sim')) { encerra(); fecha($('#limpar'), () => { anuncia('Imagens apagadas do site.'); $('#propria').focus({preventScroll: true}) }) }
  else if (a('#rev-corpo')) { marca('revisao_aberta', naFoto() ? 'foto' : T ? '3d' : '2d'); revisa(naFoto() ? msgFoto() : msgCorpo(), 'simulador') }
  else if (x = a('[data-copia]')) copia(x.dataset.copia, x);
  else if (a('[data-sorteia]')) { const l = $$('#grade [data-arte]').map(b => flash(b.dataset.arte)).filter(livre); abreFicha(l[Math.random() * l.length | 0].id) }
  else if (x = a('[data-vista]')) { vista = x.dataset.vista; if (reg && reg.v !== vista) reg = null; reg ? pintaRegiao() : escolhe(null); $(`[data-vista=${vista}]`).focus() }
  else if (a('#abre3d')) abreTres(true);
  else if (a('#fecha3d')) fechaTres('', true);
  else if ((x = a('[data-cam]')) && T) camera(x.dataset.cam);
  else if ((x = a('[data-move]')) && T) {
    if (x.dataset.move === 'centro') { giro = 0; poeAngulo(); if (at) at.chave = ''; aplicaTres(false).then(focaTres) }
    else { const [h, w] = x.dataset.move.split(','); T.empurra(h / 100, w / 100) ? aplicaTres(false, true) : naoCabe() }
  }
  else if (a('#inteiro') && T) { longe = !longe; $('#inteiro').textContent = longe ? 'Ver de perto' : 'Corpo inteiro'; focaTres() }
  else if (a('[data-simular]')) abreTres();
  else if (a('#inteiro')) { escolhe(null); $('[data-vista]').focus({preventScroll: true}) }
  else if (a('#combina')) { combina = reg; filtro = 'Todos'; tudo = true; pintaMural(); vaiPara('#mural'); $('[data-limpa]').focus({preventScroll: true}) }
  else if (x = a('[data-testa]')) {
    mexeuCorpo = true; const f = flash(x.dataset.testa); // experimentar não guarda a arte na seleção
    if (!usaFlash(f.id)) return fecha(x.closest('dialog'), () => vaiPara('.teste')); pintaMinis(); abreTres();
    escolhe((reg && reg.formatos.includes(f.formato) ? reg : REG.find(r => r.formatos[0] === f.formato && r.v === 'frente') || REG.find(r => r.id === 'antebraco')).id, true);
    fecha(x.closest('dialog'), () => { vaiPara('.teste'); $('[name=regiao]:checked')?.focus({preventScroll: true}) });
  }
  else if (x = a('[data-parecida]')) {
    const s = x.dataset.parecida; if (ESTILOS.includes(s)) b.estilo = s; b.ref = x.dataset.ref || ''; b.comRef = true; guardaIdeia(); pintaOpc();
    fecha(x.closest('dialog'), () => { mostra(ESTILOS.includes(s) ? 1 : 0); vaiPara('#criar'); $(`[data-passo=${PASSOS[passo][0]}] legend`).focus({preventScroll: true}) });
  }
});
/* Tocar em uma opção já avança. Pelo teclado, as setas só mudam a escolha e o Enter continua. */
let toque = false;
$('#briefing').addEventListener('pointerdown', () => toque = true); $('#briefing').addEventListener('keydown', () => toque = false);
document.addEventListener('change', e => {
  const {name, value} = e.target;
  if (name === 'corpo3d') return trocaCorpo(value);
  if (name === 'tom3d') { tomI = +value; $('#tom-n').textContent = TRES.tons[tomI][0].toLowerCase(); return T?.tom(TRES.tons[tomI][1]) }
  if (name === 'regiao') { giro = 0; poeAngulo(); marca('arte_aplicada', T ? '3d' : '2d'); escolhe(value); $(`[name=regiao][value=${value}]`).focus({preventScroll: true}) }
  else if (name === 'peca') ativa(pecas.find(p => p.k === +value));
  else if (name === 'arte') { const somou = !at || proprias.has(at.arte); if (!usaFlash(value)) return pintaMinis(); if (somou) { pintaMinis(); $(`[name=arte][value="${value}"]`)?.focus({preventScroll: true}); return escolhe(reg?.id, true) } marca('arte_aplicada', T ? '3d' : '2d'); limita(true); pintaRegiao() }
  else if (name?.startsWith('b-')) { b[name.slice(2)] = value; guardaIdeia(); $('#erro').textContent = ''; if (toque) setTimeout(avanca, 160) }
});
$('#escala').addEventListener('input', () => { mexeuTam = true; if (!T) return pintaTeste(); const v = +$('#escala').value; at.tam = v; dizTamanho(atual(), v, +$('#escala').max); T.tamanho(v); pintaPecas() });
addEventListener('storage', e => { if (e.key === 'gm-selecao') { sel = guarda.le('gm-selecao', []).filter(flash); pintaSelecao() } else if (e.key === 'gm-ideia' && e.newValue === null) { b = {...VAZIA}; apagada = null; $('#ideia').value = ''; $('#previa').textContent = ''; $('#zap-ideia').href = zap('Olá, Gustavo!'); pintaOpc(); mostra(0); pintaRascunho() } }); // apagar em uma aba vale para as outras

$('#abre3d').hidden = !TRES?.ligado; pintaOpc(); mostra(0); pintaRascunho(); pintaMural(); escolhe(reg.id, true);
/* Ficha por link: #gm-001 abre a arte direto. Código que não existe mais explica e oferece um caminho. */
const porLink = () => { if ($('dialog[open]')) return; const h = location.hash.toLowerCase(), f = C.flashes.find(f => '#' + f.id.toLowerCase() === h); f ? abreFicha(f.id, true) : /^#(ex|gm)-\d+$/.test(h) ? abreSumida() : h === '#mural' && !temMural && vaiPara('#feitas') };
addEventListener('hashchange', porLink); porLink();
}
