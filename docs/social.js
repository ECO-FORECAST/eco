/* Eco · peças da rede social usadas pela Comunidade e pela página do jogo:
   texto com @menções e links (com aviso antes de sair do Eco) e o botão de curtir. */
(function () {
  const T = (pt, en) => (window.ECO ? ECO.t(pt, en) : pt);
  const PEDACOS = /(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+|@[A-Za-z0-9_.]{3,24})/g;

  // texto da publicação: @apelido em destaque e links que avisam antes de sair do site
  function textoRico(texto) {
    const frag = document.createDocumentFragment();
    let ultimo = 0;
    for (const m of String(texto).matchAll(PEDACOS)) {
      if (m.index > ultimo) frag.append(texto.slice(ultimo, m.index));
      let p = m[0];
      if (p.startsWith('@')) {
        const s = document.createElement('a'); s.className = 'mencao'; s.textContent = p.replace(/\.+$/, '');
        s.href = 'perfil.html?u=' + encodeURIComponent(s.textContent.slice(1)); frag.append(s);
        if (p.endsWith('.')) frag.append(p.slice(s.textContent.length));
      } else {
        const fim = (p.match(/[.,;:!?)\]]+$/) || [''])[0];   // pontuação no fim não faz parte do link
        if (fim) p = p.slice(0, -fim.length);
        const url = p.startsWith('http') ? p : 'https://' + p;
        let host = url; try { host = new URL(url).hostname; } catch (e) {}
        const a = document.createElement('a');
        a.href = url; a.textContent = p; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow ugc'; a.className = 'link-fora';
        a.onclick = (ev) => {
          if (!confirm(T(`Você vai sair do Eco e abrir ${host}.\n\nEsse link foi publicado por outra pessoa; o Eco não confere o que tem lá. Continuar?`,
                         `You are leaving Eco to open ${host}.\n\nThis link was posted by someone else; Eco does not check what is there. Continue?`))) ev.preventDefault();
        };
        frag.append(a);
        if (fim) frag.append(fim);
      }
      ultimo = m.index + m[0].length;
    }
    if (ultimo < String(texto).length) frag.append(String(texto).slice(ultimo));
    return frag;
  }

  // curtidas de várias publicações de uma vez: Map(id -> { n, minha })
  async function carregarCurtidas(sb, ids, euId) {
    const mapa = new Map(ids.map((id) => [id, { n: 0, minha: false }]));
    if (!ids.length) return mapa;
    const { data, error } = await sb.from('curtidas').select('post,usuario').in('post', ids);
    if (error) return mapa;   // sem a tabela (banco antigo): sem curtidas, mas a página funciona
    for (const c of data || []) {
      const m = mapa.get(c.post); if (!m) continue;
      m.n++; if (c.usuario === euId) m.minha = true;
    }
    return mapa;
  }

  // estilo do coração, do tamanho do Instagram (24 px), colocado uma vez na página
  if (!document.getElementById('eco-social-css')) {
    const st = document.createElement('style'); st.id = 'eco-social-css';
    st.textContent = `
      .curtir { display:inline-flex; align-items:center; gap:6px; border:0; background:none; color:var(--ink, #1f2328); font:inherit; font-size:.95rem; font-weight:600;
                cursor:pointer; padding:4px 8px 4px 0; line-height:1; -webkit-tap-highlight-color:transparent; }
      .curtir svg { width:24px; height:24px; flex:0 0 24px; }
      .curtir svg path { fill:none; stroke:currentColor; stroke-width:1.9; stroke-linejoin:round; }
      .curtir.minha svg path { fill:#ed4956; stroke:#ed4956; }
      .curtir.minha .n { color:var(--ink, #1f2328); }
      .curtir:disabled { cursor:default; opacity:.85; }
      .curtir.pulou svg { animation:eco-pula .35s ease; }
      @keyframes eco-pula { 0% { transform:scale(1); } 40% { transform:scale(1.25); } 100% { transform:scale(1); } }`;
    document.head.appendChild(st);
  }
  const CORACAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6s-7.6-4.6-9.6-9.3C1 7.9 3 4.6 6.4 4.4c2.1-.1 3.7 1 4.6 2.6.9-1.6 2.5-2.7 4.6-2.6 3.4.2 5.4 3.5 4 6.9-2 4.7-9.6 9.3-9.6 9.3z"/></svg>';

  // botão do coração com a contagem; sem login, só mostra a contagem
  function botaoCurtir(sb, postId, info, euId) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'curtir';
    const pinta = () => {
      b.classList.toggle('minha', info.minha);
      b.innerHTML = CORACAO + '<span class="n">' + (info.n || '') + '</span>';
      b.title = info.minha ? T('Descurtir', 'Unlike') : T('Curtir', 'Like');
      b.setAttribute('aria-pressed', info.minha ? 'true' : 'false');
    };
    pinta();
    if (!euId) { b.disabled = true; b.title = T('Entre para curtir', 'Sign in to like'); return b; }
    b.onclick = async () => {
      b.disabled = true;
      const antes = { ...info };
      info.minha = !info.minha; info.n += info.minha ? 1 : -1; pinta();   // muda na hora; desfaz se o banco recusar
      if (info.minha) { b.classList.remove('pulou'); void b.offsetWidth; b.classList.add('pulou'); }
      const { error } = antes.minha
        ? await sb.from('curtidas').delete().eq('post', postId).eq('usuario', euId)
        : await sb.from('curtidas').insert({ post: postId, usuario: euId });
      if (error && !/duplicate/i.test(error.message || '')) { Object.assign(info, antes); pinta(); }
      b.disabled = false;
    };
    return b;
  }

  // foto do perfil: a foto do Google (se a pessoa escolheu usar) ou um círculo com a inicial
  const CORES = ['#2445a6', '#0f7b6c', '#b54708', '#7a2e98', '#a61e4d', '#1d6fa5', '#5c6b1f', '#9c4221'];
  function avatar(perfil, tamanho) {
    const t = tamanho || 32, ap = (perfil && perfil.apelido) || '?';
    const caixa = document.createElement('span'); caixa.className = 'avatar';
    caixa.style.cssText = `width:${t}px;height:${t}px;flex:0 0 ${t}px;font-size:${Math.round(t * 0.42)}px`;
    let h = 0; for (const c of ap) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const inicial = () => { caixa.textContent = ap[0].toUpperCase(); caixa.style.background = CORES[h % CORES.length]; };
    if (ap === 'eco') { const i = document.createElement('img'); i.alt = 'Eco'; i.src = 'marca/eco-icone.svg?v=2'; caixa.style.background = 'transparent'; caixa.append(i); return caixa; }
    if (perfil && perfil.foto_url) {
      const i = document.createElement('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.loading = 'lazy';
      i.src = /googleusercontent\.com\//.test(perfil.foto_url)   // foto do Google: pede no tamanho certo
        ? perfil.foto_url.replace(/=s\d+(-c)?$/, '') + '=s' + Math.max(64, t * 2) + '-c' : perfil.foto_url;
      i.onerror = () => { i.remove(); inicial(); };
      caixa.append(i);
    } else inicial();
    return caixa;
  }
  // nome clicável que leva ao perfil
  function linkPerfil(perfil, comFoto, tamanho) {
    const ap = (perfil && perfil.apelido) || '—';
    const a = document.createElement('a'); a.className = 'link-perfil'; a.href = 'perfil.html?u=' + encodeURIComponent(ap);
    if (comFoto) a.append(avatar(perfil, tamanho || 28));
    const n = document.createElement('span'); n.className = 'autor'; n.textContent = '@' + ap; a.append(n);
    const s = selo(perfil && perfil.selo); if (s) a.append(s);
    return a;
  }
  // selo: oficial (o Eco), fundador, verificado. Só o Eco dá selo (no banco); o site só mostra.
  function selo(tipo) {
    if (!tipo) return null;
    const en = window.ECO && ECO.en;
    const nome = { oficial: en ? 'Official account' : 'Conta oficial', fundador: en ? 'Founder' : 'Fundador', verificado: en ? 'Verified' : 'Verificado' }[tipo];
    if (!nome) return null;
    const s = document.createElement('span'); s.className = 'selo-v selo-' + tipo; s.title = nome; s.setAttribute('aria-label', nome);
    s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l2.6 2 3.2-.4 1.2 3 3 1.2-.4 3.2 2 2.6-2 2.6.4 3.2-3 1.2-1.2 3-3.2-.4-2.6 2-2.6-2-3.2.4-1.2-3-3-1.2.4-3.2-2-2.6 2-2.6-.4-3.2 3-1.2 1.2-3 3.2.4z"/><path d="M10.3 15.6l-3.2-3.2 1.4-1.4 1.8 1.8 5.2-5.2 1.4 1.4z" fill="#fff"/></svg>'
;
    return s;
  }
  if (!document.getElementById('eco-avatar-css')) {
    const st = document.createElement('style'); st.id = 'eco-avatar-css';
    st.textContent = `
      .avatar { display:inline-flex; align-items:center; justify-content:center; border-radius:50%; overflow:hidden; color:#fff; font-weight:700; background:var(--line, #ddd); }
      .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
      .link-perfil { display:inline-flex; align-items:center; gap:8px; color:inherit; text-decoration:none; }
      .link-perfil:hover .autor { text-decoration:underline; }
      a.mencao { text-decoration:none; } a.mencao:hover { text-decoration:underline; }
      .selo-v { display:inline-flex; align-items:center; gap:3px; margin-left:-4px; vertical-align:middle; }
      .selo-v svg { width:16px; height:16px; fill:#1d9bf0; flex:0 0 16px; }
      .selo-oficial svg { fill:#c69214; } .selo-fundador svg { fill:#7c3aed; }
      .compartilhar { position:relative; display:inline-block; }
      .bt-compartilhar { display:inline-flex; align-items:center; gap:6px; border:1px solid var(--line-strong); border-radius:999px; background:var(--surface); color:var(--ink); font:inherit; font-weight:700; font-size:.9rem; padding:8px 14px; cursor:pointer; }
      .bt-compartilhar svg { width:17px; height:17px; fill:currentColor; } .bt-compartilhar:hover { border-color:var(--brand); color:var(--brand); }
      .menu-compartilhar { position:absolute; z-index:30; top:calc(100% + 6px); left:0; min-width:250px; background:var(--surface); border:1px solid var(--line); border-radius:14px; box-shadow:0 10px 30px rgba(0,0,0,.15); padding:6px; display:grid; }
      .menu-compartilhar[hidden] { display:none; }
      .menu-compartilhar a, .menu-compartilhar button { display:block; text-align:left; padding:9px 12px; border-radius:10px; color:var(--ink); text-decoration:none; font:inherit; font-size:.92rem; background:none; border:0; cursor:pointer; }
      .menu-compartilhar a:hover, .menu-compartilhar button:hover { background:var(--bg); }
      .menu-compartilhar .no-eco { font-weight:700; color:var(--brand); border-bottom:1px solid var(--line); border-radius:10px 10px 0 0; }
      .bt-compartilhar.mini { padding:5px 10px; font-size:.82rem; }`;
    document.head.appendChild(st);
  }

  // "Entrar / criar conta" leva junto a página onde a pessoa estava, para voltar a ela depois do login
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href^="comunidade.html"]');
    if (!a || /volta=/.test(a.getAttribute('href'))) return;
    const aqui = location.pathname.split('/').pop() || 'index.html';
    if (aqui === 'comunidade.html') return;
    a.setAttribute('href', 'comunidade.html?volta=' + encodeURIComponent(aqui + location.search) + (window.ECO && ECO.en ? '&lang=en' : ''));
  }, true);
  // Compartilhar: no celular abre o menu do próprio aparelho (WhatsApp, mensagens, Instagram, Facebook, Telegram…);
  // no computador abre um menu com WhatsApp, Facebook, X e "Copiar link" (o Instagram não aceita link pelo computador).
  function botaoCompartilhar(texto, url, extra) {   // extra = { rotulo, acao }: ex. "No meu perfil"
    const en = window.ECO && ECO.en, T = (pt, e) => (en ? e : pt);
    const caixa = document.createElement('span'); caixa.className = 'compartilhar';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bt-compartilhar';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16.1a2.9 2.9 0 0 0-2 .8l-7.1-4.2a3.3 3.3 0 0 0 0-1.4l7-4.1A3 3 0 1 0 15 5a3.3 3.3 0 0 0 .1.7l-7 4.1a3 3 0 1 0 0 4.4l7.1 4.2a2.8 2.8 0 0 0-.1.6 2.9 2.9 0 1 0 2.9-2.9z"/></svg><span>' + T('Compartilhar', 'Share') + '</span>';
    const menu = document.createElement('div'); menu.className = 'menu-compartilhar'; menu.hidden = true;
    const msg = texto + '\n' + url;
    const opcoes = [
      ['WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(msg)],
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url)],
      ['X (Twitter)', 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(texto) + '&url=' + encodeURIComponent(url)],
      ['Telegram', 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(texto)],
      ['Reddit', 'https://www.reddit.com/submit?url=' + encodeURIComponent(url) + '&title=' + encodeURIComponent(texto)],
      ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url)],
      ['E-mail', 'mailto:?subject=' + encodeURIComponent('Eco') + '&body=' + encodeURIComponent(msg)]];
    for (const [nome, href] of opcoes) {
      const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = nome;
      a.onclick = () => { menu.hidden = true; }; menu.append(a);
    }
    const celular = !!(navigator.share && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
    if (extra) {   // primeiro: compartilhar dentro do Eco
      const x = document.createElement('button'); x.type = 'button'; x.className = 'no-eco'; x.textContent = extra.rotulo;
      x.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); menu.hidden = true; extra.acao(); };
      menu.prepend(x);
      if (celular) {   // no celular, os apps do aparelho (WhatsApp, Instagram…) vêm num item só
        [...menu.querySelectorAll('a')].forEach((a) => a.remove());
        const apps = document.createElement('button'); apps.type = 'button'; apps.textContent = T('WhatsApp, Instagram e outros apps…', 'WhatsApp, Instagram and other apps…');
        apps.onclick = async (ev) => { ev.stopPropagation(); menu.hidden = true; try { await navigator.share({ text: texto, url }); } catch (e) {} };
        x.after(apps);
      }
    }
    const copiar = document.createElement('button'); copiar.type = 'button'; copiar.textContent = T('Copiar link (para Instagram e outros)', 'Copy link (for Instagram and others)');
    copiar.onclick = async () => {
      try { await navigator.clipboard.writeText(msg); copiar.textContent = T('Link copiado ✓', 'Link copied ✓'); }
      catch (e) { prompt(T('Copie o link:', 'Copy the link:'), url); }
      setTimeout(() => { menu.hidden = true; copiar.textContent = T('Copiar link (para Instagram e outros)', 'Copy link (for Instagram and others)'); }, 1200);
    };
    menu.append(copiar);
    b.onclick = async (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      if (!extra && celular) {   // celular: menu do aparelho, com todos os apps
        try { await navigator.share({ text: texto, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      menu.hidden = !menu.hidden;
    };
    document.addEventListener('click', (ev) => { if (!caixa.contains(ev.target)) menu.hidden = true; });
    caixa.append(b, menu);
    return caixa;
  }
  // "Entrar / criar conta" leva junto a página onde a pessoa estava (definido abaixo)
  window.ECO_SOCIAL = { textoRico, carregarCurtidas, botaoCurtir, avatar, linkPerfil, selo, botaoCompartilhar };
})();
