/* Eco - idioma do site. Português é a base (texto do HTML); inglês fica aqui (EN); espanhol, francês, alemão,
   italiano e japonês ficam em lang/<código>.js, traduzidos a partir do inglês.
   Ordem de escolha: ?lang= no endereço > escolha guardada no aparelho > idioma do celular/navegador (o que não tivermos vira inglês). */
(function () {
  const ler = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const IDIOMAS = [['pt', 'Português'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['ja', '日本語']];
  const VALIDO = (c) => IDIOMAS.some((x) => x[0] === c);
  const LOCAL = { pt: 'pt-BR', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', ja: 'ja-JP' };
  const PRONTOS = ['pt', 'en', 'es', 'fr', 'de', 'it', 'ja'];   // idiomas com tradução publicada
  const daUrl = new URLSearchParams(location.search).get('lang');
  const prefs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'pt']).map((x) => String(x).slice(0, 2).toLowerCase());
  const doAparelho = prefs.find((c) => VALIDO(c) && PRONTOS.includes(c)) || 'en';
  // ?lang= vale só para esta visita: um link recebido de outra pessoa não troca o idioma de quem abre.
  // Só o seletor do rodapé guarda a escolha. Abrir ?lang= no idioma do próprio aparelho apaga uma escolha antiga.
  if (VALIDO(daUrl) && daUrl === doAparelho) { try { localStorage.removeItem('eco_lang'); } catch (e) {} }
  const guardado = ler('eco_lang');
  let lang = VALIDO(daUrl) ? daUrl : VALIDO(guardado) ? guardado : doAparelho;
  if (!PRONTOS.includes(lang)) lang = 'en';
  const en = lang !== 'pt';                 // "en" = qualquer idioma que não seja português (usa os textos em inglês como base)
  const raiz = document.documentElement;
  raiz.lang = LOCAL[lang] ? (lang === 'pt' ? 'pt-BR' : lang) : 'en';
  if (en) {
    raiz.classList.add('traduzindo');   // esconde a página só até trocar os textos (evita piscar em português)
    setTimeout(() => raiz.classList.remove('traduzindo'), 1500);
  }
  if (lang !== 'pt' && lang !== 'en') document.write('<script src="/lang/' + lang + '.js?v=20261226a"><\/script>');

  // tradução a partir do inglês: frase exata, ou modelo com partes variáveis (nomes, números)
  let MODELOS = null;
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function traduzir(s) {
    const D = window.ECO_DIC;
    if (!D || s == null) return s;
    const ex = D.e[s];
    if (ex != null) return ex;
    if (!MODELOS) MODELOS = (D.m || []).map(([orig, trad]) => {
      const vars = []; const partes = orig.split(/\$\{(.+?)\}/);
      let re = '^';
      partes.forEach((p, i) => { if (i % 2) { vars.push(p); re += '([\\s\\S]*?)'; } else re += esc(p); });
      return { re: new RegExp(re + '$'), vars, trad, peso: partes.filter((_, i) => !(i % 2)).join('').length };
    }).sort((a, b) => b.peso - a.peso);   // modelos mais específicos primeiro
    for (const m of MODELOS) {
      const r = m.re.exec(s);
      if (!r) continue;
      return m.trad.replace(/\$\{(.+?)\}/g, (_, v) => { const k = m.vars.indexOf(v); const val = k >= 0 ? r[k + 1] : ''; return D.e[val] != null ? D.e[val] : val; });
    }
    return s;
  }

  const EN = {
    // comum
    'marca': 'Intelligence for an Uncertain World',
    'marca.rede': 'The global social network for predictive intelligence',
    'feed.boas': 'See Eco’s forecasts, make your call and compare who gets it right. No betting: here what counts is being right.', 'feed.entrar': 'Sign in', 'feed.ver': 'See live forecasts',
    'nav.inicio': 'Home', 'nav.ligas': 'Leagues', 'jogar.h1': 'Can you beat the machine?', 'jogar.sub': 'Say who wins. After the match, see who got it right: you, your friends or Eco.', 'nav.futebol': 'Football', 'liga.chamada.t': '👥 Friends league', 'liga.chamada.s': 'Create yours, invite people and see who gets more right.', 'fut.chamada.t': '🏆 Who will win the title?', 'fut.chamada.s': 'See each team’s chance according to Eco and vote for your champion.', 'nav.buscar': 'Search', 'nav.placar': 'Leaderboard', 'nav.perfil': 'Profile',
    'aba.chuva': 'Rain', 'rod.termos': 'Terms of Use', 'rod.priv': 'Privacy Policy',
    'ini.sobre': 'Eco · Intelligence for an Uncertain World', 'ini.h1': 'The global social network for predictive intelligence.',
    'ini.sub': 'Eco works out the chance of what will happen, logs every forecast in advance and checks it in public. Vote too, compare with Eco and see who gets it right more often.',
    'ini.bt2': 'See the forecasts', 'ini.areas': 'What Eco forecasts',
    'ini.fut.t': 'Football', 'ini.fut.p': 'Win, draw or loss before and during the match, in 18 competitions in Brazil and Europe.',
    'ini.fut.n': 'right before kick-off, on seasons the model had never seen',
    'ini.chu.t': 'Rain in Rio', 'ini.chu.p': 'Will it rain in your neighbourhood in the next 3 hours? Updated every 30 minutes from the city\'s 33 rain gauges.',
    'ini.chu.n': 'better than the historical average, tested on 2022–2024',
    'ini.com.t': 'Community', 'ini.com.p': 'Vote before kick-off and live, comment on matches, follow the best forecasters and build your own track record.',
    'ini.com.n': 'You × Eco <small>who gets it right more?</small>',
    'ini.mer.t': 'Markets', 'ini.mer.p': 'How will Bitcoin and the world’s main stock markets close this month? Eco’s chance, settled by the official source.',
    'ini.mer.n': 'New <small>Bitcoin and world stock markets</small>', 'ini.todas': 'See all Eco questions →',
    'ini.breve': 'Coming soon: economics (inflation, interest rates) and more topics, always with a public scoreboard.',
    'ini.conf.t': 'Why trust Eco?', 'ini.conf.p': 'Every forecast is logged before the event and never changes afterwards. Hits and misses are shown on the scoreboard. Eco is not a bookmaker and does not encourage betting.', 'aba.futebol': 'Football', 'aba.comunidade': 'Community',
    'com.faixa.t': 'Eco Community', 'com.faixa.s': 'the global social network for predictive intelligence', 'com.faixa.cta': 'Vote on matches and compare with Eco →',
    'breve.titulo': 'Coming soon to Eco',
    'breve.1': 'Economy', 'breve.2': 'Stocks', 'breve.3': 'Politics', 'breve.4': 'Elections', 'breve.5': 'Conflicts',
    'assinatura': 'Eco · Intelligence for an Uncertain World',
    'como.titulo': 'How it works',
    'placar.titulo': "Eco's scoreboard",
    'carregando': 'loading…',

    'link.metodo': 'How we measure →',
    'btn.metodo': 'How we measure our accuracy',
    'met.titulo': 'Eco · How we measure',
    'met.descricao': 'How Eco tests its own forecasts: method, results by league, calibration, limitations and version history.',

    // chuva
    'chuva.titulo': 'Eco · Will it rain in Rio?',
    'chuva.descricao': 'Eco: will it rain in your Rio de Janeiro neighbourhood in the next 3 hours? Forecast updated every 30 minutes.',
    'chuva.sobre': 'Rain · Rio de Janeiro',
    'cid.ny': 'New York', 'cid.tq': 'Tokyo',
    'chuva.h1': 'Will it rain in your neighbourhood in the next 3 hours?',
    'chuva.sub': "A statistical forecast made every 30 minutes from Alerta Rio's 33 rain gauges and 14 years of records.",
    'chuva.k1': 'rain gauges across the city, read every 30 minutes',
    'chuva.k2b': '14 years', 'chuva.k2': 'of measured rain to learn from',
    'chuva.k3b': '42% better', 'chuva.k3': 'than the historical average, tested on 2022–2024',
    'chuva.bairro': 'Your neighbourhood',
    'chuva.bairro.ph': 'Type your neighbourhood, e.g. Tijuca',
    'chuva.outros': 'Other neighbourhoods',
    'chuva.outros.nota': 'Chance of rain in the next 3 hours. Tap a neighbourhood to see its forecast.',
    'chuva.mapa': 'On the map',
    'chuva.mapa.aria': 'Map of Rio with the chance of rain at each point',
    'chuva.leg1': 'up to 10%', 'chuva.leg2': '10 to 30%', 'chuva.leg3': '30 to 60%', 'chuva.leg4': 'over 60%',
    'chuva.placar.nota': 'Every forecast is checked 3 hours later against the rain that actually fell.',
    'chuva.como': "Eco reads the rain measured by Alerta Rio's 33 gauges every 30 minutes and compares it with 14 years of history. Tested on 2022–2024, years it had never seen, it made about 42% less error than each neighbourhood's historical average. It is a chance, not a certainty: in a storm, always follow the Civil Defence.",
    'chuva.fontes': 'Data: <a href="https://www.sistema-alerta-rio.com.br/">Sistema Alerta Rio</a> (Rio City Hall) · temperature: <a href="https://open-meteo.com/">Open-Meteo</a>.',

    // futebol
    'fut.titulo': 'Eco · Football',
    'fut.descricao': 'Eco Football: the chance of a win, draw or loss in every match, before and during the game, with a public scoreboard of hits and misses.',
    'fut.sobre': 'Football · Brazil and Europe',
    'fut.h1': 'The chance of every result, before and during the match.',
    'fut.sub': 'Probabilities from a statistical model, updated every 15 minutes while matches are on. Eco is not a bookmaker and does not encourage betting.',
    'fut.k1': 'of results called before kick-off, on seasons the model had never seen (Brazil and Europe, 2025–2026)',
    'fut.k2': 'called at half-time, in the same test',
    'fut.k3': "competitions: Brazil's league, cup and state championships, Europe's big five leagues and the Champions League",
    'fut.filtros': 'Filter by competition',
    'fut.visoes': 'What to see', 'fut.v.jogos': 'Matches', 'fut.v.resultados': 'Results', 'fut.v.campeoes': 'Title race',
    'fut.placar.nota': 'Every forecast is sealed 60 minutes before kick-off and never changes. Here it is checked against the 90-minute result, hit or miss.',
    'fut.vivo': 'Live', 'fut.prox': 'Upcoming', 'fut.fim': 'Finished',
    'fut.campeao': 'Who will win the league?',
    'fut.campeao.nota': 'Eco plays out the rest of each league 10,000 times and counts how often each team wins the title, qualifies for a continental cup or goes down. Tap a team to see its chance of finishing in each position.',
    'fut.como': 'Eco rates every team from more than 14,000 matches in Brazil and Europe and looks at who actually takes the field (line-ups and absences) and the quality of the chances each team creates and concedes (expected goals, xG). During the match it recalculates with the score, the minute and red cards. Tested on seasons it had never seen (2025–2026), it called the most likely result in 52% of matches before kick-off and 62% at half-time. In the Brasileirão it was 52%, while average bookmaker odds called 53% over the same seasons. Every forecast is logged before the match and checked on Eco\'s scoreboard.',
  };

  function aplicar() {
    if (en) {
      const V = (k) => (EN[k] == null ? null : traduzir(EN[k]));
      document.querySelectorAll('[data-i18n]').forEach((e) => { const v = V(e.dataset.i18n); if (v != null) e.innerHTML = v; });
      document.querySelectorAll('[data-i18n-ph]').forEach((e) => { const v = V(e.dataset.i18nPh); if (v != null) e.placeholder = v; });
      document.querySelectorAll('[data-i18n-aria]').forEach((e) => { const v = V(e.dataset.i18nAria); if (v != null) e.setAttribute('aria-label', v); });
      const t = document.querySelector('meta[name="eco-titulo"]');
      if (t && V(t.content)) document.title = V(t.content);
      const d = document.querySelector('meta[name="description"]');
      if (d && d.dataset.i18n && V(d.dataset.i18n)) d.content = V(d.dataset.i18n);
    }
    // idioma: sem botões no topo; um seletor discreto no rodapé (o idioma do celular já vem escolhido)
    const rod = document.querySelector('footer.rodape .dentro');
    if (rod && !rod.querySelector('.idioma-sel')) {
      const lab = document.createElement('label'); lab.className = 'idioma-sel';
      lab.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin-top:12px;font-size:.85rem;color:var(--muted)';
      const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Idioma / Language');
      sel.style.cssText = 'font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:4px 8px';
      IDIOMAS.filter(([c]) => PRONTOS.includes(c)).forEach(([c, nome]) => { const o = document.createElement('option'); o.value = c; o.textContent = nome; if (c === lang) o.selected = true; sel.append(o); });
      sel.onchange = () => { if (sel.value === doAparelho) { try { localStorage.removeItem('eco_lang'); } catch (e) {} } else gravar('eco_lang', sel.value); const u = new URL(location.href); u.searchParams.set('lang', sel.value); location.replace(u.toString()); };
      lab.append('🌐', sel); rod.append(lab);
    }
    // os links internos levam o idioma junto
    if (en) document.querySelectorAll('.topo-site a[href$=".html"], .barra-baixo a[href$=".html"]').forEach((a) => { const u = new URL(a.href); u.searchParams.set('lang', lang); a.href = u.toString(); });
    raiz.classList.remove('traduzindo');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicar); else aplicar();

  const ORD_EN = (n) => { const r = n % 100; return n + (r >= 11 && r <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
  const TIMES = { 'Vasco DA Gama': 'Vasco', 'Sao Paulo': 'São Paulo', 'Gremio': 'Grêmio', 'Vitoria': 'Vitória', 'Atletico-MG': 'Atlético-MG', 'Atletico Paranaense': 'Athletico-PR',
    'Fortaleza EC': 'Fortaleza', 'RB Bragantino': 'Bragantino', 'Ceara': 'Ceará', 'Goias': 'Goiás', 'Criciuma': 'Criciúma', 'Cuiaba': 'Cuiabá', 'America Mineiro': 'América-MG', 'Avai': 'Avaí',
    'Nautico Recife': 'Náutico', 'Atletico Goianiense': 'Atlético-GO', 'Atletico Madrid': 'Atlético de Madrid', 'Alaves': 'Alavés', 'Malaga': 'Málaga', 'Deportivo La Coruna': 'La Coruña', 'AS Roma': 'Roma', 'AC Milan': 'Milan',
    'Paris Saint Germain': 'PSG', 'Stade Brestois 29': 'Brest', 'Estac Troyes': 'Troyes', '1899 Hoffenheim': 'Hoffenheim', 'FSV Mainz 05': 'Mainz 05', 'SC Paderborn 07': 'Paderborn', 'Bodo/Glimt': 'Bodø/Glimt', 'Lask Linz': 'LASK' };
  window.ECO = {
    lang, en,
    t: (pt, ing) => (lang === 'pt' ? pt : lang === 'en' ? ing : traduzir(ing)),
    tr: traduzir,
    loc: LOCAL[lang],
    // nomes dos times como a gente escreve (a fonte dos dados manda sem acento). arruma() troca dentro de jogos, listas e tabelas.
    arruma: (x) => {
      if (Array.isArray(x)) { x.forEach(ECO.arruma); return x; }
      if (!x || typeof x !== 'object') return x;
      for (const k of ['mandante', 'visitante', 'nome']) {
        if (typeof x[k] === 'string') x[k] = TIMES[x[k]] || x[k]; else if (x[k]) ECO.arruma(x[k]);
      }
      if (x.eventos) ECO.arruma(x.eventos);
      return x;
    },
    ord: (n) => ({ pt: n + 'º', en: ORD_EN(n), es: n + '.º', it: n + 'º', fr: n === 1 ? '1er' : n + 'e', de: n + '.', ja: n + '位' }[lang]),
    soma100: (arr) => {   // arredonda probabilidades para os inteiros somarem exatamente 100 (evita 55% + 46% = 101%)
      const v = arr.map((x) => Math.max(0, Number(x) || 0) * 100), base = v.map(Math.floor);
      let falta = 100 - base.reduce((a, b) => a + b, 0);
      v.map((x, i) => [x - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (falta > 0) { base[i]++; falta--; } });
      return base.map((x) => x / 100);
    },
    dec: (v, casas) => (v == null ? '—' : Number(v).toLocaleString(LOCAL[lang], { maximumFractionDigits: casas ?? 1 })),
  };
})();

// ---------- Eco como aplicativo: "Adicionar à Tela de Início" ----------
(function () {
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  const instalado = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const celular = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const naHome = /\/(index\.html)?$/.test(location.pathname);
  let pedido = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; mostrar(); });
  const T = (pt, en) => (window.ECO ? ECO.t(pt, en) : pt);
  const dispensou = () => { try { return Date.now() - Number(localStorage.getItem('eco_app_nao') || 0) < 14 * 86400000; } catch (e) { return false; } };
  function mostrar() {
    if (instalado || !celular || !naHome || dispensou() || document.getElementById('eco-app')) return;
    if (!ios && !pedido) return;   // no Android, só aparece quando o navegador deixa instalar
    const main = document.querySelector('main'); if (!main) return;
    const box = document.createElement('div'); box.id = 'eco-app';
    box.style.cssText = 'display:flex;align-items:center;gap:12px;background:var(--surface,#fff);border:1px solid var(--line,#e3e6ea);border-radius:14px;padding:12px 14px;margin:0 0 12px;box-shadow:0 2px 10px rgba(0,0,0,.05)';
    const ic = document.createElement('img'); ic.src = '/marca/app-192.png?v=3'; ic.alt = ''; ic.style.cssText = 'width:44px;height:44px;border-radius:10px;flex:0 0 44px';
    const tx = document.createElement('div'); tx.style.cssText = 'flex:1;font-size:.88rem;line-height:1.35';
    const b = document.createElement('b'); b.textContent = T('Tenha o Eco como aplicativo', 'Get Eco as an app');
    const s = document.createElement('div'); s.style.color = 'var(--muted,#667)';
    s.textContent = ios ? T('No Safari, toque em Compartilhar ⬆ (se não aparecer, ele fica no menu ≡ da barra de baixo) e depois em "Adicionar à Tela de Início".', 'In Safari, tap Share ⬆ (if you can’t see it, it’s in the ≡ menu on the bottom bar), then "Add to Home Screen".')
                        : T('Grátis, sem loja: fica na tela do seu celular.', 'Free, no app store: it sits on your home screen.');
    tx.append(b, s);
    box.append(ic, tx);
    if (!ios) {
      const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = T('Instalar', 'Install');
      ok.style.cssText = 'font:inherit;font-weight:700;background:#DB2777;color:#fff;border:0;border-radius:999px;padding:8px 14px;cursor:pointer';
      ok.onclick = async () => { if (!pedido) return; pedido.prompt(); try { await pedido.userChoice; } catch (e) {} pedido = null; box.remove(); };
      box.append(ok);
    }
    const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', T('Agora não', 'Not now')); x.textContent = '✕';
    x.style.cssText = 'font:inherit;background:none;border:0;color:var(--muted,#667);font-size:1rem;padding:4px;cursor:pointer';
    x.onclick = () => { try { localStorage.setItem('eco_app_nao', String(Date.now())); } catch (e) {} box.remove(); };
    box.append(x);
    const jg = document.getElementById('jogar');   // na página inicial o jogo vem primeiro
    if (jg && !jg.hidden) jg.after(box); else main.prepend(box);
  }
  if (ios) { if (document.readyState === 'complete') setTimeout(mostrar, 2500); else window.addEventListener('load', () => setTimeout(mostrar, 2500)); }
})();

// ---------- De onde vêm as visitas (só contadores: dia, origem e idioma; nada pessoal) ----------
// Links de divulgação usam ?ref=nome-do-canal (ex.: ecoforecast.ai/?ref=chelsea-fancast).
// Conta 1 visita por sessão do navegador e guarda a primeira origem, para saber de onde veio quem se cadastrou.
(function () {
  try {
    if (navigator.webdriver || /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp/i.test(navigator.userAgent)) return;
    if (sessionStorage.getItem('eco_visita')) return;
    const q = new URLSearchParams(location.search);
    let o = (q.get('ref') || q.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    if (!o) {
      let h = '';
      try { h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
      if (h === location.hostname) return;   // navegação dentro do próprio site
      const mapa = [[/google\./, 'google'], [/bing\./, 'bing'], [/duckduckgo/, 'duckduckgo'], [/(^|\.)t\.co$|twitter|x\.com/, 'x'],
        [/facebook|fb\./, 'facebook'], [/instagram/, 'instagram'], [/reddit/, 'reddit'], [/ycombinator/, 'hackernews'],
        [/producthunt/, 'producthunt'], [/linkedin|lnkd/, 'linkedin'], [/whatsapp|wa\.me/, 'whatsapp'], [/youtube|youtu\.be/, 'youtube'],
        [/bsky/, 'bluesky'], [/t\.me|telegram/, 'telegram'], [/github/, 'github']];
      o = h ? ((mapa.find(([r]) => r.test(h)) || [null, h.replace(/[^a-z0-9-]/g, '-').slice(0, 40)])[1]) : 'direto';
    }
    sessionStorage.setItem('eco_visita', o);
    if (!localStorage.getItem('eco_origem')) localStorage.setItem('eco_origem', o);
    fetch('https://ukkbripnrgsdegnxxqwa.supabase.co/rest/v1/rpc/registrar_visita', {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_x2Olc-rTdo1sA0lOJw1pGw_kTI1FvVU' },
      body: JSON.stringify({ p_origem: o, p_idioma: (window.ECO && ECO.lang) || 'pt' }),
    }).catch(() => {});
  } catch (e) {}
})();
