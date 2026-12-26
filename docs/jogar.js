/* Eco · "Você acerta mais que a máquina?": um jogo por vez, voto antes do cadastro, resultado, duelo do mês e sequência.
   Regras: o voto não se troca; quem não tem conta vota e o voto fica guardado no aparelho até criar a conta (o banco confere se a
   votação ainda está aberta); são lotes de 5 jogos, com fim (nada de rolagem sem fim nem de passar sozinho para o próximo). */
(function () {
  const T = (pt, en) => ECO.t(pt, en);
  const LOTE = 5, MIN = 60000, DIA = 86400000;
  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) || padrao; } catch (e) { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const el = (tag, attrs, ...filhos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); }
    for (const f of filhos.flat()) if (f != null) e.append(f);
    return e;
  };
  const pct = (v) => { const p = Number(v); return p < 0.01 ? '<1%' : p > 0.99 ? '>99%' : Math.round(p * 100) + '%'; };
  const placar = (a, b) => a + '\u2060–\u2060' + b;   // não quebra a linha no meio do placar
  const maior = (p) => p.indexOf(Math.max(...p));
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = (ms) => new Promise((ok) => setTimeout(ok, calmo ? 0 : ms));

  // ---------- votos guardados no aparelho (de quem ainda não tem conta) ----------
  // { "1557532:pre": { i: 0|1|2, t: quando votou, ini: hora do apito } }
  const LOCAIS = 'eco_votos';
  function locais() {   // joga fora o que já passou de 10 dias
    const v = ler(LOCAIS, {}); let mudou = false;
    for (const [k, x] of Object.entries(v)) if (!x || !/^\d+:(pre|aovivo)$/.test(k) || ![0, 1, 2].includes(x.i) || Date.now() - new Date(x.ini).getTime() > 10 * DIA) { delete v[k]; mudou = true; }
    if (mudou) gravar(LOCAIS, v);
    return v;
  }
  function guardar(evento, rodada, escolha, inicio) {
    const v = locais(), k = evento + ':' + rodada;
    if (v[k]) return true;   // votou, está votado: vale o primeiro
    v[k] = { i: escolha, t: Date.now(), ini: inicio };
    return gravar(LOCAIS, v);
  }
  const abertosLocais = () => Object.entries(locais()).filter(([k, x]) => k.endsWith(':pre') && new Date(x.ini).getTime() - 15 * MIN > Date.now());
  const pre = (id) => { const x = locais()[id + ':pre']; return x ? x.i : null; };
  // criou a conta (ou entrou): manda os votos guardados. O banco só aceita os que ainda estão no prazo; o resto continua só no aparelho.
  async function enviar(sb, usuario) {
    const v = locais(); let foram = 0;
    for (const [k, x] of Object.entries(v)) {
      const [evento, rodada] = k.split(':'), p = [0, 0, 0]; p[x.i] = 100;
      const passou = rodada === 'pre' ? new Date(x.ini).getTime() - 15 * MIN <= Date.now() : Date.now() - new Date(x.ini).getTime() > 2 * 3600000;
      if (passou) { if (rodada === 'aovivo') delete v[k]; continue; }
      try {
        const { error } = await sb.from('palpites').insert({ usuario, evento: Number(evento), rodada, p_casa: p[0], p_empate: p[1], p_fora: p[2] });
        if (!error) { foram++; delete v[k]; } else if (/duplicate|row-level|foreign key/i.test(error.message || '')) delete v[k];   // já tinha votado pela conta, ou a votação fechou
      } catch (e) {}
    }
    gravar(LOCAIS, v);
    if (foram) { try { sessionStorage.setItem('eco_votos_entraram', String(foram)); } catch (e) {} }
    return foram;
  }

  // ---------- estilo ----------
  const st = document.createElement('style');
  st.textContent = `
    .jg { display:grid; gap:12px; margin-bottom:14px; }
    .jg h1 { font-size:clamp(1.62rem, 7.4vw, 2.1rem); line-height:1.12; letter-spacing:-.02em; margin:4px 0 4px; }
    .jg .sub { color:var(--muted); margin:0; font-size:.97rem; line-height:1.45; }
    .jg-c { background:var(--surface); border:1px solid var(--line); border-radius:18px; padding:15px 16px; box-shadow:var(--shadow); }
    .jg-cima { display:flex; justify-content:space-between; gap:10px; font-size:.82rem; color:var(--muted); }
    .jg-pontos { display:flex; gap:5px; align-items:center; }
    .jg-pontos i { width:18px; height:5px; border-radius:9px; background:var(--line-strong); } .jg-pontos i.ok { background:var(--brand); }
    .jg-q { font-size:1.18rem; line-height:1.25; font-weight:800; margin:10px 0 12px; letter-spacing:-.01em; }
    .jg-op { display:grid; grid-template-columns:1fr .74fr 1fr; gap:8px; }
    .jg-op button { min-height:92px; border:2px solid var(--line-strong); border-radius:14px; background:var(--surface); color:var(--ink); font:inherit; font-weight:700; font-size:.95rem; line-height:1.15;
      padding:10px 5px; cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px; overflow-wrap:anywhere; transition:transform .12s, border-color .12s, background .12s; -webkit-tap-highlight-color:transparent; }
    .jg-op button img { width:34px; height:34px; object-fit:contain; }
    .jg-op button .x { font-size:1.5rem; line-height:34px; height:34px; color:var(--muted); font-weight:800; }
    .jg-op button:hover { border-color:var(--brand); } .jg-op button:active { transform:scale(.96); }
    .jg-op button.sel { border-color:var(--brand); background:var(--brand-soft); box-shadow:0 0 0 1px var(--brand) inset; }
    .jg-dica { margin:11px 0 0; text-align:center; color:var(--muted); font-size:.88rem; line-height:1.4; }
    .jg-bt { display:flex; width:100%; justify-content:center; align-items:center; text-align:center; gap:8px; border:0; border-radius:14px; padding:13px 16px; margin-top:12px; background:var(--brand); color:#fff; font:inherit; font-weight:700; text-decoration:none; cursor:pointer; box-sizing:border-box; }
    .jg-bt:disabled { opacity:.55; } .jg-bt.fraco { background:none; color:var(--brand); border:1px solid var(--line-strong); }
    @media (prefers-color-scheme: dark) { .jg-bt:not(.fraco) { color:#1b0a13; } }
    .jg-vd { font-size:1.12rem; line-height:1.3; font-weight:800; margin:10px 0 12px; }
    .jg-l { display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:2px 10px; font-size:.92rem; margin-top:9px; }
    .jg-l b { font-variant-numeric:tabular-nums; } .jg-l .n { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .jg-l .n em { font-style:normal; font-weight:700; color:var(--brand); font-size:.78rem; margin-left:6px; }
    .jg-l .tr { grid-column:1 / -1; height:9px; border-radius:9px; background:var(--line); overflow:hidden; }
    .jg-l .tr i { display:block; height:100%; width:0; border-radius:9px; background:var(--draw); transition:width .7s cubic-bezier(.2, .8, .2, 1); }
    .jg-l.fav .tr i { background:linear-gradient(90deg, #F97316, #EC4899); } .jg-l.fav b { color:var(--brand); }
    .jg-entra { animation:jg-entra .32s ease both; } @keyframes jg-entra { from { opacity:0; transform:translateY(10px); } }
    .jg-soc { display:flex; justify-content:center; margin-top:10px; }
    .jg-sino { text-align:center; } .jg-mini { border:0; background:none; color:var(--brand); font:inherit; font-size:.9rem; font-weight:700; cursor:pointer; padding:10px 8px 0; }
    .jg-lnk { border:0; background:none; color:inherit; font:inherit; text-decoration:underline; cursor:pointer; padding:4px; }
    .jg-duelo { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .jg-duelo .pl { font-size:1.28rem; font-weight:800; letter-spacing:-.01em; } .jg-duelo .pl small { font-size:.8rem; font-weight:600; color:var(--muted); letter-spacing:0; }
    .jg-duelo .fg { font-weight:700; white-space:nowrap; } .jg-duelo .dc { flex-basis:100%; color:var(--muted); font-size:.86rem; margin-top:-6px; }
    .jg-res { border-color:color-mix(in srgb, var(--brand) 45%, var(--line)); background:linear-gradient(130deg, color-mix(in srgb, #F97316 9%, var(--surface)), color-mix(in srgb, #EC4899 11%, var(--surface))); position:relative; overflow:hidden; }
    .jg-r { display:grid; grid-template-columns:30px minmax(0, 1fr) auto; gap:10px; align-items:center; padding:10px 0; border-top:1px solid var(--line); } .jg-r:first-child { border-top:0; }
    .jg-r .m { font-size:1.3rem; text-align:center; } .jg-r .j { font-weight:700; line-height:1.25; } .jg-r .j small { display:block; font-weight:500; color:var(--muted); font-size:.82rem; margin-top:2px; }
    .jg-r .e { font-size:.8rem; color:var(--muted); text-align:right; white-space:nowrap; }
    .jg-soma { text-align:center; margin-top:8px; } .jg-soma .g { font-size:1.75rem; font-weight:800; letter-spacing:-.02em; }
    .jg-linha { display:flex; align-items:center; gap:12px; color:inherit; text-decoration:none; } .jg-linha .em { font-size:1.75rem; } .jg-linha b { display:block; line-height:1.25; } .jg-linha div span { display:block; color:var(--muted); font-size:.88rem; line-height:1.4; margin-top:2px; }
    .jg-linha .vai { margin-left:auto; flex:0 0 auto; background:var(--brand); color:#fff; font-weight:700; border-radius:999px; padding:9px 14px; font-size:.9rem; }
    @media (prefers-color-scheme: dark) { .jg-linha .vai { color:#1b0a13; } }
    .jg-conf { position:absolute; inset:0; pointer-events:none; } .jg-conf i { position:absolute; top:-12px; width:8px; height:13px; border-radius:2px; animation:jg-cai 1.7s ease-in forwards; }
    @keyframes jg-cai { to { transform:translateY(460px) rotate(560deg); opacity:0; } }
    @media (prefers-reduced-motion: reduce) { .jg-entra { animation:none; } .jg-l .tr i { transition:none; } }`;
  document.head.appendChild(st);

  const escudo = (t) => { if (!t.escudo) return null; const i = el('img', { alt: '', referrerpolicy: 'no-referrer', src: t.escudo }); i.onerror = () => i.remove(); return i; };
  function confete(caixa) {
    if (calmo) return;
    const c = el('div', { class: 'jg-conf', 'aria-hidden': 'true' }), cores = ['#F97316', '#EC4899', '#FACC15', '#22C55E', '#3B82F6'];
    for (let k = 0; k < 26; k++) c.append(el('i', { style: `left:${(k * 37) % 100}%;background:${cores[k % 5]};animation-delay:${(k % 9) * 70}ms` }));
    caixa.append(c); setTimeout(() => c.remove(), 2800);
  }
  const hora = (iso) => new Date(iso).toLocaleTimeString(ECO.loc, { hour: '2-digit', minute: '2-digit' });
  const dia = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  function quando(iso) {   // "Hoje, 17:00" · "Amanhã, 08:00" · "seg., 28/12, 17:00"
    const n = Math.round((dia(iso) - dia(Date.now())) / DIA);
    if (n === 0) return T('Hoje', 'Today') + ', ' + hora(iso);
    if (n === 1) return T('Amanhã', 'Tomorrow') + ', ' + hora(iso);
    return new Date(iso).toLocaleString(ECO.loc, { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  const lg = (sep) => ECO.en ? sep + 'lang=' + ECO.lang : '';
  const camp = (j) => j.competicao === 'Italiano' && ECO.en ? 'Serie A' : (j.competicao || '');
  const nomes = (m, v) => [m, T('Empate', 'Draw'), v];

  // ---------- aviso no celular quando sai o resultado (a pessoa liga e desliga; o banco limita a 2 por dia) ----------
  const iphone = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const instalado = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const temAviso = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let chaveP = null;
  const chave = (sb) => (chaveP = chaveP || Promise.resolve(sb.rpc('aviso_chave_publica')).then(({ data }) => (typeof data === 'string' && data ? data : null)).catch(() => null));
  const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function inscrever(sb, reg, k) {
    const pedir = () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(k) });
    let s; try { s = await pedir(); } catch (e) { const velho = await reg.pushManager.getSubscription(); if (!velho) throw e; await velho.unsubscribe(); s = await pedir(); }
    const j = s.toJSON(), { error } = await sb.rpc('ligar_aviso', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_idioma: ECO.lang, p_fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo' });
    if (error) { await s.unsubscribe().catch(() => {}); throw error; }
    gravar('eco_aviso_em', Date.now());
  }
  async function desligar(sb) {   // também ao sair da conta: o aparelho para de receber avisos dela
    if (!temAviso) return;
    const reg = await navigator.serviceWorker.getRegistration(), s = reg && await reg.pushManager.getSubscription(); if (!s) return;
    try { await sb.rpc('desligar_aviso', { p_endpoint: s.endpoint }); } catch (e) {}
    await s.unsubscribe().catch(() => {});
  }
  // onde = 'cartao' (botão pequeno, some se já estiver ligado) | 'cheio' (fim do lote) | 'perfil' (mostra também o estado e o desligar)
  function sino(sb, onde) {
    const cx = el('div', { class: 'jg-sino', hidden: '' });
    (async () => {
      const k = await chave(sb); if (!k) return;
      if (!temAviso) {
        if (iphone && !instalado && onde !== 'cartao') { cx.hidden = false; cx.replaceChildren(el('p', { class: 'jg-dica' }, T('🔔 No iPhone, o aviso de resultado funciona com o Eco na Tela de Início.', '🔔 On iPhone, result alerts work with Eco on your Home Screen.'), ' ', T('No Safari, toque em Compartilhar ⬆ (se não aparecer, ele fica no menu ≡ da barra de baixo) e depois em "Adicionar à Tela de Início".', 'In Safari, tap Share ⬆ (if you can’t see it, it’s in the ≡ menu on the bottom bar), then "Add to Home Screen".'))); }
        return;
      }
      const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
      const atual = await reg.pushManager.getSubscription();
      let ligado = false; if (atual && Notification.permission === 'granted') { const { data } = await sb.rpc('aviso_ligado', { p_endpoint: atual.endpoint }); ligado = data === true; }
      const desenhar = (msg) => {
        cx.hidden = false;
        if (ligado) {
          if (onde === 'cartao') { cx.hidden = !msg; cx.replaceChildren(el('p', { class: 'jg-dica' }, T('✓ Combinado: a gente te avisa.', '✓ Deal: we’ll let you know.'))); return; }
          cx.replaceChildren(el('p', { class: 'jg-dica' }, T('🔔 Avisos ligados neste aparelho.', '🔔 Alerts are on for this device.'), ' ', el('button', { type: 'button', class: 'jg-lnk', onclick: async () => { await desligar(sb); ligado = false; desenhar(); } }, T('Desligar', 'Turn off')))); return;
        }
        if (Notification.permission === 'denied') {
          if (onde === 'cartao') { cx.hidden = true; return; }
          cx.replaceChildren(el('p', { class: 'jg-dica' }, T('🔕 Os avisos do Eco estão bloqueados nas configurações do seu navegador.', '🔕 Eco alerts are blocked in your browser settings.'))); return;
        }
        const bt = el('button', { type: 'button', class: onde === 'cartao' ? 'jg-mini' : 'jg-bt fraco' }, T('🔔 Me avise quando sair o resultado', '🔔 Tell me when the result is in'));
        bt.onclick = async () => {   // no iPhone o pedido tem que sair direto do toque
          bt.disabled = true;
          try { if ((await Notification.requestPermission()) === 'granted') { await inscrever(sb, reg, k); ligado = true; } desenhar(true); }
          catch (e) { bt.disabled = false; bt.textContent = T('Não deu agora. Tente de novo.', 'That didn’t work. Try again.'); }
        };
        cx.replaceChildren(...[bt, onde === 'cartao' ? null : el('p', { class: 'jg-dica', style: 'margin-top:7px;font-size:.8rem' }, T('No máximo 2 por dia, nunca de madrugada.', 'Two a day at most, never at night.'))].filter(Boolean));
      };
      if (ligado && onde === 'cartao') return;
      if (ligado && Date.now() - ler('eco_aviso_em', 0) > 7 * DIA) inscrever(sb, reg, k).catch(() => {});   // mantém idioma e horário em dia
      desenhar();
    })().catch(() => {});
    return cx;
  }

  // ---------- a parte de cima da página inicial ----------
  // o = { onde, sb, eu, membro, jogos, meus: Map("id:pre" -> 0|1|2), resumo: Map }
  function montar(o) {
    const { sb, eu, membro, jogos, meus } = o;
    const raiz = el('div', { class: 'jg' });
    const topoRes = el('div', { hidden: '' }), abre = el('div', {}), baralho = el('div', {}), errou = el('div', {}), liga = el('div', {});
    raiz.append(topoRes, abre, baralho, errou, liga);
    o.onde.replaceChildren(raiz);
    const votei = (id) => meus.has(id + ':pre') || (!membro && pre(id) != null);
    const hojeK = () => new Date().toLocaleDateString('en-CA');
    const feitos = () => { const h = ler('eco_hoje', {}); return h.d === hojeK() ? h.n : 0; };
    let extra = 0;   // a pessoa pediu mais um lote
    const abertos = () => jogos.filter((j) => j.status === 'agendado' && j.prob && new Date(j.data).getTime() - 15 * MIN > Date.now() && new Date(j.data).getTime() - Date.now() < 7 * DIA);
    const BR = /bras|liberta|copa do brasil|sul-?americ|champions/i;
    const fila = () => abertos().filter((j) => !votei(j.id)).sort((a, b) => (new Date(a.data) - (BR.test(a.competicao) ? DIA : 0)) - (new Date(b.data) - (BR.test(b.competicao) ? DIA : 0)));

    // --- abertura: visitante vê a pergunta; quem tem conta vê o próprio duelo com o Eco ---
    async function abertura() {
      const guardados = abertosLocais().length;
      if (!membro) {
        abre.replaceChildren(el('h1', {}, T('Você acerta mais que a máquina?', 'Can you beat the machine?')),
          el('p', { class: 'sub' }, T('Diga quem vence. No fim do jogo, veja quem acertou: você, seus amigos ou o Eco.', 'Say who wins. After the match, see who got it right: you, your friends or Eco.')));
        if (guardados && fila().length && feitos() < LOTE) abre.append(el('p', { class: 'sub guardado', style: 'margin-top:8px' }, '💾 ', guardados === 1 ? T('Você tem 1 voto guardado só neste aparelho.', 'You have 1 vote saved only on this device.') : T(`Você tem ${guardados} votos guardados só neste aparelho.`, `You have ${guardados} votes saved only on this device.`), ' ',
          el('a', { href: 'comunidade.html', style: 'font-weight:700' }, T('Criar conta para valerem', 'Create an account to make them count'))));
        return;
      }
      let d = null; try { ({ data: d } = await sb.rpc('meu_jogo')); } catch (e) {}
      const m = (d && d.mes) || { jogos: 0 }, chama = (d && d.chama) || 0;
      const barra = el('div', { class: 'jg-c jg-duelo' });
      if (m.jogos) barra.append(el('div', { class: 'pl' }, T('Você', 'You') + ` ${m.eu} × ${m.eco} Eco `, el('small', {}, T('neste mês', 'this month'))));
      else barra.append(el('div', { class: 'pl' }, T('Você acerta mais que a máquina?', 'Can you beat the machine?')));
      if (chama) barra.append(el('div', { class: 'fg', title: T('Rodadas seguidas com voto seu', 'Rounds in a row with a vote from you') }, `🔥 ${chama}`));
      let dica = '';
      if (chama && !d.acesa) dica = T('Vote em um jogo desta rodada para manter a sequência.', 'Vote on one match this round to keep your streak.');
      else if (m.jogos) dica = m.eu > m.eco ? T('Você está na frente da máquina.', 'You’re ahead of the machine.') : m.eu === m.eco ? T('Empate com a máquina. O próximo jogo decide.', 'Level with the machine. The next match decides.') : T('O Eco está na frente. Dá para virar.', 'Eco is ahead. You can turn it around.');
      else dica = T('O duelo começa quando o seu primeiro jogo terminar.', 'The duel starts when your first match ends.');
      barra.append(el('div', { class: 'dc' }, dica));
      let entraram = 0; try { entraram = Number(sessionStorage.getItem('eco_votos_entraram')) || 0; sessionStorage.removeItem('eco_votos_entraram'); } catch (e) {}
      if (entraram) barra.append(el('div', { class: 'dc', style: 'margin-top:0;color:#2e9e4f;font-weight:700' }, entraram === 1 ? T('✓ Seu voto entrou na conta.', '✓ Your vote is now on your account.') : T(`✓ Seus ${entraram} votos entraram na conta.`, `✓ Your ${entraram} votes are now on your account.`)));
      abre.replaceChildren(barra);
    }

    // --- um jogo por vez ---
    function pontos(n) { return el('div', { class: 'jg-pontos', role: 'img', 'aria-label': n + '/' + LOTE }, ...Array.from({ length: LOTE }, (_, k) => el('i', { class: k < n ? 'ok' : '' }))); }
    function jogar(entra) {
      const f = fila(), n = Math.min(LOTE, Math.max(0, feitos() - extra * LOTE));
      if (!f.length && !abertos().length) { baralho.replaceChildren(); return; }
      if (n >= LOTE || !f.length) { fim(f.length); return; }
      const j = f[0], nm = nomes(j.mandante.nome, j.visitante.nome);
      const c = el('section', { class: 'jg-c' + (entra ? ' jg-entra' : ''), 'aria-label': T('Vote: quem vence?', 'Vote: who wins?') });
      const dica = el('p', { class: 'jg-dica' }, membro ? T('Toque em quem vence. O palpite do Eco aparece depois do seu voto.', 'Tap who wins. Eco’s pick shows up after your vote.') : T('Toque em quem vence e veja o palpite do Eco. Sem cadastro.', 'Tap who wins and see Eco’s pick. No sign-up.'));
      let escolha = null;
      const confirma = el('button', { type: 'button', class: 'jg-bt', hidden: '' });
      const bts = nm.map((x, i) => el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
        if (escolha === i) { confirma.click(); return; }
        escolha = i; bts.forEach((b, k) => { b.classList.toggle('sel', k === i); b.setAttribute('aria-pressed', String(k === i)); });
        confirma.hidden = false; confirma.textContent = T('Confirmar', 'Confirm') + ': ' + x; dica.textContent = T('Depois de confirmar, o voto não muda.', 'Once confirmed, your vote can’t be changed.');
      } }, i === 1 ? el('span', { class: 'x', 'aria-hidden': 'true' }, '×') : (escudo(i ? j.visitante : j.mandante) || el('span', { class: 'x', 'aria-hidden': 'true' }, '⚽')), el('span', {}, x.replace('Unentschieden', 'Unent\u00ADschieden'))));
      confirma.onclick = async () => {
        if (escolha == null || confirma.disabled) return;
        confirma.disabled = true; bts.forEach((b) => (b.disabled = true));
        let falha = false;
        if (membro) {
          const p = [0, 0, 0]; p[escolha] = 100;
          try { const { error } = await sb.from('palpites').insert({ usuario: eu.id, evento: j.id, rodada: 'pre', p_casa: p[0], p_empate: p[1], p_fora: p[2] }); falha = !!error && !/duplicate/i.test(error.message || ''); } catch (e) { falha = true; }
        } else falha = !guardar(j.id, 'pre', escolha, j.data);
        if (falha) { dica.textContent = T('Não deu para votar: a rodada pode ter fechado.', 'Could not vote: the round may have closed.'); confirma.disabled = false; bts.forEach((b) => (b.disabled = false)); return; }
        meus.set(j.id + ':pre', escolha);
        gravar('eco_hoje', { d: hojeK(), n: feitos() + 1 });
        try { navigator.vibrate && navigator.vibrate(14); } catch (e) {}
        revelar(j, escolha);
        if (o.votou) o.votou(j, escolha);
      };
      c.append(el('div', { class: 'jg-cima' }, el('span', {}, quando(j.data) + ' · ' + camp(j)), pontos(n)),
        el('div', { class: 'jg-q' }, T(`${nm[0]} x ${nm[2]}: quem vence?`, `${nm[0]} vs ${nm[2]}: who wins?`)), el('div', { class: 'jg-op' }, ...bts), dica, confirma);
      baralho.replaceChildren(c);
    }

    // --- votou: o Eco mostra a carta dele ---
    function revelar(j, meu) {
      const p = ECO.soma100(j.prob), k = maior(p), nm = nomes(j.mandante.nome, j.visitante.nome), n = Math.min(LOTE, feitos() - extra * LOTE);
      const doEco = k === 1 ? T('empate', 'a draw') : nm[k];
      const c = el('section', { class: 'jg-c jg-entra', 'aria-live': 'polite' });
      const frase = meu === k ? T(`🤝 O Eco também vai de ${doEco}.`, `🤝 Eco also goes for ${doEco}.`) : T(`⚔️ Você contra o Eco! Ele vai de ${doEco}.`, `⚔️ You against Eco! It goes for ${doEco}.`);
      const linhas = p.map((v, i) => { const b = el('i', {}); requestAnimationFrame(() => requestAnimationFrame(() => (b.style.width = v * 100 + '%')));
        return el('div', { class: 'jg-l' + (i === k ? ' fav' : '') }, el('span', { class: 'n' }, nm[i], i === meu ? el('em', {}, T('seu voto', 'your vote')) : null), el('b', {}, pct(v)), el('span', { class: 'tr' }, b)); });
      c.append(el('div', { class: 'jg-cima' }, el('span', {}, nm[0] + ' x ' + nm[2]), pontos(n)), el('div', { class: 'jg-vd' }, frase), ...linhas);
      if (p[meu] < 0.25) c.append(el('p', { class: 'jg-dica' }, T('🦓 Você foi na zebra. Se der, é para contar para todo mundo.', '🐴 You backed the underdog. If it lands, you’ll have a story to tell.')));
      const galera = el('p', { class: 'jg-dica', hidden: '' }); c.append(galera);
      if (membro) Promise.resolve(sb.from('comunidade_resumo').select('pessoas,casa,empate,fora').eq('evento', j.id).eq('rodada', 'pre').maybeSingle()).then(({ data: r }) => {
        if (!r || r.casa == null || Number(r.pessoas) < 5) return;   // com pouca gente a porcentagem não diz nada
        const g = [r.casa, r.empate, r.fora].map((x) => Math.round(Number(x)) + '%'), total = r.pessoas;
        galera.hidden = false; galera.textContent = T(`A galera (${total} votos)`, `Everyone (${total} votes)`) + ': ' + nm.map((x, i) => x + ' ' + g[i]).join(' · ');
      }).catch(() => {});
      if (!membro) {
        const limite = new Date(new Date(j.data).getTime() - 15 * MIN).toISOString(), ate = quando(limite);
        c.append(el('p', { class: 'jg-dica' }, T(`💾 Voto guardado neste aparelho. Para valer no placar, crie a conta até: ${ate}.`, `💾 Vote saved on this device. To make it count, create your account by: ${ate}.`)));
      }
      const acabou = n >= LOTE || !fila().length;
      const seg = el('button', { type: 'button', class: 'jg-bt', onclick: () => jogar(true) }, acabou ? T('Ver meu resumo', 'See my summary') : T('Próximo jogo →', 'Next match →'));
      c.append(seg);
      const meuNome = meu === 1 ? T('empate', 'a draw') : nm[meu];
      const txt = T(`⚽ ${nm[0]} x ${nm[2]}: eu vou de ${meuNome}. O Eco vai de ${doEco}. E você?`, `⚽ ${nm[0]} vs ${nm[2]}: I’m going for ${meuNome}. Eco goes for ${doEco}. What about you?`);
      if (window.ECO_SOCIAL) { const s = ECO_SOCIAL.botaoCompartilhar(txt, 'https://ecoforecast.ai/jogo.html?id=' + j.id + '&ref=desafio'); s.querySelector('.bt-compartilhar').classList.add('mini'); s.querySelector('.bt-compartilhar span').textContent = T('Desafiar um amigo', 'Challenge a friend'); c.append(el('div', { class: 'jg-soc' }, s)); }
      if (membro) c.append(sino(sb, 'cartao'));
      baralho.replaceChildren(c);
      if (membro) abertura(); else abre.querySelectorAll('.guardado').forEach((x) => x.remove());   // o aviso já está no cartão
    }

    // --- fim do lote: acaba de verdade ---
    function fim(sobra) {
      const prox = abertos().filter((j) => votei(j.id)).sort((a, b) => new Date(a.data) - new Date(b.data))[0], n = feitos();
      const c = el('section', { class: 'jg-c jg-entra', style: 'text-align:center' }, el('div', { style: 'font-size:2rem;line-height:1.2' }, '✅'),
        el('div', { class: 'jg-vd', style: 'margin:4px 0 4px' }, sobra ? T('Feito por hoje!', 'Done for today!') : T('Você já votou em todos os jogos abertos.', 'You’ve voted on every open match.')));
      if (prox) { const q = quando(prox.data), a = prox.mandante.nome, b = prox.visitante.nome; c.append(el('p', { class: 'jg-dica', style: 'margin-top:0' }, T(`Seu próximo jogo é ${a} x ${b} (${q}). Volte depois do apito final para ver se você acertou.`, `Your next match is ${a} vs ${b} (${q}). Come back after the final whistle to see if you got it right.`))); }
      const g = abertosLocais().length;
      if (!membro && g) c.append(el('a', { class: 'jg-bt', href: 'comunidade.html' }, g === 1 ? T('Criar conta e valer meu voto', 'Create an account and make my vote count') : T(`Criar conta e valer meus ${g} votos`, `Create an account and make my ${g} votes count`)));
      else c.append(el('a', { class: 'jg-bt', href: 'liga.html' + lg('?') }, T('👥 Jogar com a minha turma', '👥 Play with my friends')));
      if (sobra && n) c.append(el('button', { type: 'button', class: 'jg-bt fraco', onclick: () => { extra++; jogar(true); } }, T('Votar em mais jogos', 'Vote on more matches')));
      if (membro) c.append(sino(sb, 'cheio'));
      baralho.replaceChildren(c);
    }

    // --- saiu o resultado dos meus votos ---
    async function resultados() {
      const vistos = new Set(ler('eco_vistos', [])), desde = new Date(Date.now() - 7 * DIA).toISOString(), CE = 'id,mandante,visitante,inicio,resultado,placar,eco_p,eco_p15';
      let lista = [];
      if (membro) {
        const { data } = await sb.from('palpites').select('evento,p_casa,p_empate,p_fora,eventos!inner(' + CE + ')').eq('usuario', eu.id).eq('rodada', 'pre').not('eventos.resultado', 'is', null).gte('eventos.inicio', desde).limit(100);
        lista = (data || []).filter((x) => x.eventos).map((x) => ({ ...x.eventos, meu: maior([x.p_casa, x.p_empate, x.p_fora].map(Number)) }));
      }
      const loc = Object.entries(locais()).filter(([k]) => k.endsWith(':pre')).map(([k, x]) => [Number(k.split(':')[0]), x.i]).filter(([id]) => !lista.some((y) => y.id === id));
      if (loc.length) {
        const { data } = await sb.from('eventos').select(CE).in('id', loc.map((x) => x[0])).not('resultado', 'is', null).limit(100);
        (data || []).forEach((e) => { const x = loc.find((y) => y[0] === e.id); if (x) lista.push({ ...e, meu: x[1] }); });
      }
      lista = lista.filter((x) => x.resultado != null && !vistos.has(x.id)).sort((a, b) => new Date(a.inicio) - new Date(b.inicio)).slice(-10);
      if (!lista.length) { try { navigator.clearAppBadge && navigator.clearAppBadge().catch(() => {}); } catch (e) {} return; }
      ECO.arruma(lista);
      const n = lista.length, c = el('section', { class: 'jg-c jg-res jg-entra', 'aria-live': 'polite' });
      const bt = el('button', { type: 'button', class: 'jg-bt' }, T('Ver se acertei', 'See if I got it right'));
      c.append(el('div', { class: 'jg-vd', style: 'margin:0' }, n === 1 ? T('🔔 Saiu o resultado do seu voto', '🔔 Your vote has a result') : T(`🔔 Saíram ${n} resultados dos seus votos`, `🔔 ${n} of your votes have results`)), bt);
      bt.onclick = async () => {
        bt.remove(); gravar('eco_vistos', [...vistos, ...lista.map((x) => x.id)].slice(-300));
        if (membro) Promise.resolve(sb.rpc('vi_resultados', { p_eventos: lista.map((x) => x.id) })).catch(() => {});   // já viu aqui: não precisa de aviso
        try { navigator.clearAppBadge && navigator.clearAppBadge().catch(() => {}); } catch (e) {}
        const cx = el('div', { style: 'margin-top:8px' }); c.append(cx);
        let eu_ = 0, eco_ = 0, com = 0;
        for (const x of lista) {
          const pe = x.eco_p15 || x.eco_p, ke = pe ? maior(pe.map(Number)) : null, r = Number(x.resultado), certo = x.meu === r, m = /(\d+)\D+(\d+)/.exec(x.placar || '');
          if (ke != null) { com++; if (ke === r) eco_++; if (certo) eu_++; }
          const voto = nomes(x.mandante, x.visitante)[x.meu];
          cx.append(el('div', { class: 'jg-r jg-entra' }, el('span', { class: 'm' }, certo ? '✅' : '❌'),
            el('div', { class: 'j' }, x.mandante + ' ' + (m ? placar(m[1], m[2]) : 'x') + ' ' + x.visitante, el('small', {}, T('Seu voto: ', 'Your vote: ') + voto)),
            el('span', { class: 'e' }, ke == null ? '' : ke === r ? T('Eco acertou', 'Eco got it') : T('Eco errou', 'Eco missed'))));
          await espera(620);
        }
        if (!com) return;
        const soma = el('div', { class: 'jg-soma jg-entra' }, el('div', { class: 'g' }, T('Você', 'You') + ` ${eu_} × ${eco_} Eco`),
          el('div', { style: 'color:var(--muted)' }, eu_ > eco_ ? T('Você venceu a máquina!', 'You beat the machine!') : eu_ === eco_ ? T('Empate com a máquina.', 'Level with the machine.') : T('Desta vez deu Eco. A próxima é sua.', 'Eco took this one. Next one’s yours.')));
        c.append(soma); if (eu_ > eco_) confete(c);
        const txt = T(`🔮 Eu ${eu_} × ${eco_} Eco. Acertei ${eu_} de ${com} contra a máquina. Você acerta mais?`, `🔮 Me ${eu_} × ${eco_} Eco. I got ${eu_} of ${com} right against the machine. Can you do better?`);
        if (window.ECO_SOCIAL) { const s = ECO_SOCIAL.botaoCompartilhar(txt, 'https://ecoforecast.ai/?ref=duelo'); s.querySelector('.bt-compartilhar span').textContent = T('Mostrar para os amigos', 'Show my friends'); c.append(el('div', { class: 'jg-soc' }, s)); }
      };
      topoRes.hidden = false; topoRes.replaceChildren(c);
    }

    // --- o Eco assume quando erra ---
    function oEcoErrou() {
      const e = jogos.filter((j) => j.status === 'encerrado' && j.placar && (j.prob_pre || j.prob) && Date.now() - new Date(j.data).getTime() < 48 * 3600000).map((j) => {
        const p = ECO.soma100(j.prob_pre || j.prob), k = maior(p), r = j.placar[0] > j.placar[1] ? 0 : j.placar[0] === j.placar[1] ? 1 : 2; return { j, p, k, r };
      }).filter((x) => x.k !== x.r).sort((a, b) => b.p[b.k] - a.p[a.k])[0];
      if (!e) return;
      const a = e.j.mandante.nome, b = e.j.visitante.nome, chance = pct(e.p[e.k]), disse = e.k === 1 ? T('empate', 'a draw') : [a, , b][e.k], pl = placar(e.j.placar[0], e.j.placar[1]);
      errou.replaceChildren(el('a', { class: 'jg-c jg-linha', href: 'jogo.html?id=' + e.j.id + lg('&') }, el('span', { class: 'em', 'aria-hidden': 'true' }, '🤖'),
        el('div', {}, el('b', {}, T(`O Eco errou ${a} x ${b}`, `Eco got ${a} vs ${b} wrong`)), el('span', {}, T(`Disse ${disse}, com ${chance}. Terminou ${pl}. Você teria acertado?`, `It said ${disse}, at ${chance}. It ended ${pl}. Would you have called it?`)))));
    }
    function convite() {
      liga.replaceChildren(el('a', { class: 'jg-c jg-linha', href: 'liga.html' + lg('?') }, el('div', {}, el('b', {}, T('👥 Jogue com a sua turma', '👥 Play with your friends')), el('span', {}, T('Crie uma liga e mande no grupo.', 'Create a league and send it to the group.'))), el('span', { class: 'vai' }, T('Criar liga', 'Create league'))));
      if (membro) Promise.resolve(sb.rpc('minhas_ligas')).then(({ data }) => {
        const m = (data && data.minhas) || []; if (!m.length) return;
        liga.replaceChildren(el('div', { class: 'jg-c' }, el('b', {}, T('👥 Suas ligas', '👥 Your leagues')), el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:10px' },
          ...m.slice(0, 6).map((l) => el('a', { class: 'chip-camp', href: 'liga.html?c=' + l.codigo + lg('&') }, l.nome + (l.eu && l.eu.votos ? ' · ' + ECO.ord(l.eu.pos) : ''))),
          el('a', { class: 'chip-camp', href: 'liga.html' + lg('?'), 'aria-label': T('Ligas', 'Leagues') }, m.length > 6 ? T('Ver todos', 'See all') : '+'))));
      }).catch(() => {});
    }

    abertura(); jogar(false); oEcoErrou(); convite();
    if (sb) resultados().catch(() => {});
    return { atualizar: () => { oEcoErrou(); if (!baralho.querySelector('.sel, .jg-vd')) jogar(false); }, jogo: () => { const f = fila(); return f.length ? f[0].id : null; } };
  }

  window.ECO_JOGAR = { locais, guardar, pre, abertosLocais, enviar, montar, sino, desligar };
})();
