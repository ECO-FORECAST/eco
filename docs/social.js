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
  function botaoCurtir(sb, postId, info, euId, alvo) {   // alvo = { tipo: 'evento'|'pergunta' }: curte um cartão em vez de uma publicação
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'curtir';
    const pinta = () => {
      b.classList.toggle('minha', info.minha);
      b.innerHTML = CORACAO + '<span class="n">' + (info.n || '') + '</span>';
      b.title = info.minha ? T('Descurtir', 'Unlike') : T('Curtir', 'Like');
      b.setAttribute('aria-pressed', info.minha ? 'true' : 'false');
    };
    pinta();
    if (!euId) { b.title = T('Entre para curtir', 'Sign in to like'); b.onclick = () => { location.href = 'comunidade.html'; }; return b; }
    b.onclick = async () => {
      b.disabled = true;
      const antes = { ...info };
      info.minha = !info.minha; info.n += info.minha ? 1 : -1; pinta();   // muda na hora; desfaz se o banco recusar
      if (info.minha) { b.classList.remove('pulou'); void b.offsetWidth; b.classList.add('pulou'); }
      const { error } = alvo
        ? (antes.minha ? await sb.from('curtidas_alvo').delete().eq('tipo', alvo.tipo).eq('alvo', postId).eq('usuario', euId)
                       : await sb.from('curtidas_alvo').insert({ tipo: alvo.tipo, alvo: postId, usuario: euId }))
        : (antes.minha ? await sb.from('curtidas').delete().eq('post', postId).eq('usuario', euId)
                       : await sb.from('curtidas').insert({ post: postId, usuario: euId }));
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
    if (ap === 'eco') { const i = document.createElement('img'); i.alt = 'Eco'; i.src = 'marca/eco-icone.svg?v=3'; caixa.style.background = 'transparent'; caixa.append(i); return caixa; }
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
    const nome = { oficial: en ? ECO.tr('Official account') : 'Conta oficial', fundador: en ? ECO.tr('Eco team') : 'Equipe do Eco', verificado: en ? ECO.tr('Verified') : 'Verificado' }[tipo];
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
      .mais { position:relative; display:inline-block; }
      .bt-mais { background:none; border:0; cursor:pointer; color:var(--muted); font:inherit; font-size:1.15rem; line-height:1; padding:2px 8px; border-radius:8px; letter-spacing:1px; }
      .bt-mais:hover { background:var(--bg); color:var(--ink); }
      .menu-mais { position:absolute; z-index:30; top:calc(100% + 4px); right:0; min-width:170px; background:var(--surface); border:1px solid var(--line); border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,.15); padding:4px; display:grid; }
      .menu-mais[hidden] { display:none; }
      .menu-mais button { text-align:left; padding:9px 12px; border-radius:8px; background:none; border:0; font:inherit; font-size:.9rem; color:var(--ink); cursor:pointer; }
      .menu-mais button:hover { background:var(--bg); }
      .estrelas { display:flex; gap:4px; justify-content:center; margin:8px 0 2px; }
      .estrela { font-size:2.1rem; line-height:1; background:none; border:0; padding:2px 4px; cursor:pointer; color:var(--line-strong); transition:transform .1s; }
      .estrela.sel { color:#f5b301; } .estrela:not(:disabled):hover { transform:scale(1.15); } .estrela:disabled { cursor:default; }
      .media-estrelas { display:flex; align-items:baseline; gap:8px; margin-top:10px; } .media-estrelas b { font-size:1.6rem; } .media-estrelas .ouro { color:#f5b301; }
      .foto-pub { display:block; width:100%; max-height:520px; object-fit:cover; border-radius:12px; margin-top:10px; background:var(--bg); cursor:zoom-in; }
      .foto-cheia { position:fixed; inset:0; z-index:100; background:rgba(0,0,0,.92); display:grid; place-items:center; cursor:zoom-out; }
      .foto-cheia img { max-width:100vw; max-height:100vh; object-fit:contain; }
      .menu-compartilhar a, .menu-compartilhar button { display:flex; align-items:center; gap:10px; text-align:left; padding:9px 12px; border-radius:10px; color:var(--ink); text-decoration:none; font:inherit; font-size:.92rem; background:none; border:0; cursor:pointer; }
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
    a.setAttribute('href', 'comunidade.html?volta=' + encodeURIComponent(aqui + location.search) + (window.ECO && ECO.en ? '&lang=' + ECO.lang : ''));
  }, true);
  // Compartilhar: no celular abre o menu do próprio aparelho (WhatsApp, mensagens, Instagram, Facebook, Telegram…);
  // no computador abre um menu com WhatsApp, Facebook, X e "Copiar link" (o Instagram não aceita link pelo computador).
  const ICONES = {
    'WhatsApp': ['0 0 24 24', '#25D366', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52s.198-.298.298-.497c.099-.198.05-.371-.025-.52s-.669-1.612-.916-2.207c-.242-.579-.487-.5-.669-.51a13 13 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074s2.096 3.2 5.077 4.487c.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413s.248-1.289.173-1.413c-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.82 9.82 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.82 11.82 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.9 11.9 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.48-8.413'],
    'Facebook': ['0 0 24 24', '#1877F2', 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a9 9 0 0 1 1.141.195v3.325a9 9 0 0 0-.653-.036 27 27 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.7 1.7 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647'],
    'X (Twitter)': ['0 0 24 24', '#000000', 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z'],
    'Telegram': ['0 0 24 24', '#26A5E4', 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm4.962 7.224c.1-.002.321.023.465.14a.5.5 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024q-.159.037-5.061 3.345-.72.495-1.302.48c-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789q.04-.324.893-.663 5.247-2.286 6.998-3.014c3.332-1.386 4.025-1.627 4.476-1.635'],
    'Reddit': ['0 0 24 24', '#FF4500', 'M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286A.72.72 0 0 0 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0m4.388 3.199a1.999 1.999 0 1 1-1.947 2.46v.002a2.37 2.37 0 0 0-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363a2.802 2.802 0 1 1 2.908 4.753c-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87a2.8 2.8 0 0 1 1.189-5.34c.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01a3.23 3.23 0 0 1 2.88-3.207 2 2 0 0 1 1.959-1.595m-8.085 8.376c-.784 0-1.459.78-1.506 1.797s.64 1.429 1.426 1.429 1.371-.369 1.418-1.385-.553-1.841-1.338-1.841m7.406 0c-.786 0-1.385.824-1.338 1.841s.634 1.385 1.418 1.385c.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797m-3.703 4.013c-.974 0-1.907.048-2.77.135a.222.222 0 0 0-.183.305 3.2 3.2 0 0 0 2.953 1.964 3.2 3.2 0 0 0 2.953-1.964.222.222 0 0 0-.184-.305 28 28 0 0 0-2.769-.135'],
    'LinkedIn': ['0 0 448 512', '#0A66C2', 'M416 32H31.9C14.3 32 0 46.5 0 64.3v383.4C0 465.5 14.3 480 31.9 480H416c17.6 0 32-14.5 32-32.3V64.3c0-17.8-14.4-32.3-32-32.3M135.4 416H69V202.2h66.5V416zM102.2 96a38.5 38.5 0 1 1 0 77 38.5 38.5 0 1 1 0-77m282.1 320h-66.4V312c0-24.8-.5-56.7-34.5-56.7-34.6 0-39.9 27-39.9 54.9V416h-66.4V202.2h63.7v29.2h.9c8.9-16.8 30.6-34.5 62.9-34.5 67.2 0 79.7 44.3 79.7 101.9z'],
    'E-mail': ['0 0 24 24', '#5f6b7a', 'M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2zm-2 0-8 5-8-5zm0 12H4V8l8 5 8-5z'],
    'link': ['0 0 24 24', '#5f6b7a', 'M10.59 13.41c.41.39.41 1.03 0 1.42-.39.39-1.03.39-1.42 0a5.003 5.003 0 0 1 0-7.07l3.54-3.54a5.003 5.003 0 0 1 7.07 0 5.003 5.003 0 0 1 0 7.07l-1.49 1.49c.01-.82-.12-1.64-.4-2.42l.47-.48a2.98 2.98 0 0 0 0-4.24 2.98 2.98 0 0 0-4.24 0l-3.53 3.53a2.98 2.98 0 0 0 0 4.24m2.82-4.24c.39-.39 1.03-.39 1.42 0a5.003 5.003 0 0 1 0 7.07l-3.54 3.54a5.003 5.003 0 0 1-7.07 0 5.003 5.003 0 0 1 0-7.07l1.49-1.49c-.01.82.12 1.64.4 2.43l-.47.47a2.98 2.98 0 0 0 0 4.24 2.98 2.98 0 0 0 4.24 0l3.53-3.53a2.98 2.98 0 0 0 0-4.24.973.973 0 0 1 0-1.42'],
    'Instagram': ['0 0 24 24', '#E4405F', 'M7.03.084c-1.277.06-2.149.264-2.91.563a5.9 5.9 0 0 0-2.124 1.388 5.9 5.9 0 0 0-1.38 2.127C.321 4.926.12 5.8.064 7.076s-.069 1.688-.063 4.947.021 3.667.083 4.947c.061 1.277.264 2.149.563 2.911.308.789.72 1.457 1.388 2.123a5.9 5.9 0 0 0 2.129 1.38c.763.295 1.636.496 2.913.552 1.278.056 1.689.069 4.947.063s3.668-.021 4.947-.082c1.28-.06 2.147-.265 2.91-.563a5.9 5.9 0 0 0 2.123-1.388 5.9 5.9 0 0 0 1.38-2.129c.295-.763.496-1.636.551-2.912.056-1.28.07-1.69.063-4.948-.006-3.258-.02-3.667-.081-4.947-.06-1.28-.264-2.148-.564-2.911a5.9 5.9 0 0 0-1.387-2.123 5.86 5.86 0 0 0-2.128-1.38C19.074.322 18.202.12 16.924.066 15.647.009 15.236-.006 11.977 0S8.31.021 7.03.084m.14 21.693c-1.17-.05-1.805-.245-2.228-.408a3.7 3.7 0 0 1-1.382-.895 3.7 3.7 0 0 1-.9-1.378c-.165-.423-.363-1.058-.417-2.228-.06-1.264-.072-1.644-.08-4.848-.006-3.204.006-3.583.061-4.848.05-1.169.246-1.805.408-2.228.216-.561.477-.96.895-1.382a3.7 3.7 0 0 1 1.379-.9c.423-.165 1.057-.361 2.227-.417 1.265-.06 1.644-.072 4.848-.08 3.203-.006 3.583.006 4.85.062 1.168.05 1.804.244 2.227.408.56.216.96.475 1.382.895s.681.817.9 1.378c.165.422.362 1.056.417 2.227.06 1.265.074 1.645.08 4.848.005 3.203-.006 3.583-.061 4.848-.051 1.17-.245 1.805-.408 2.23-.216.56-.477.96-.896 1.38a3.7 3.7 0 0 1-1.378.9c-.422.165-1.058.362-2.226.418-1.266.06-1.645.072-4.85.079s-3.582-.006-4.848-.06m9.783-16.192a1.44 1.44 0 1 0 1.437-1.442 1.44 1.44 0 0 0-1.437 1.442M5.839 12.012a6.161 6.161 0 1 0 12.323-.024 6.162 6.162 0 0 0-12.323.024M8 12.008A4 4 0 1 1 12.008 16 4 4 0 0 1 8 12.008'],
  };
  const icone = (nome) => { const i = ICONES[nome]; return i ? `<svg viewBox="${i[0]}" aria-hidden="true" style="width:18px;height:18px;fill:${i[1]};flex:0 0 18px"><path d="${i[2]}"/></svg>` : ''; };
  function botaoCompartilhar(texto, url, extra) {   // extra = { rotulo, acao }: ex. "No meu perfil"
    const en = window.ECO && ECO.en, T = (pt, e) => (window.ECO ? ECO.t(pt, e) : pt);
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
      const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = icone(nome) + '<span>' + nome + '</span>';
      a.onclick = () => { menu.hidden = true; }; menu.append(a);
    }
    const celular = !!(navigator.share && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
    if (extra) {   // primeiro: compartilhar dentro do Eco
      const x = document.createElement('button'); x.type = 'button'; x.className = 'no-eco'; x.textContent = extra.rotulo;
      x.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); menu.hidden = true; extra.acao(); };
      menu.prepend(x);
      if (celular) {   // no celular, os apps do aparelho (WhatsApp, Instagram…) vêm num item só
        [...menu.querySelectorAll('a')].forEach((a) => a.remove());
        const apps = document.createElement('button'); apps.type = 'button'; apps.innerHTML = icone('WhatsApp') + icone('Instagram') + '<span>' + T('WhatsApp, Instagram e outros apps…', 'WhatsApp, Instagram and other apps…') + '</span>';
        apps.onclick = async (ev) => { ev.stopPropagation(); menu.hidden = true; try { await navigator.share({ text: texto, url }); } catch (e) {} };
        x.after(apps);
      }
    }
    const copiar = document.createElement('button'); copiar.type = 'button';
    const rotCopiar = (txt) => { copiar.innerHTML = icone('Instagram') + icone('link') + '<span>' + txt + '</span>'; };
    rotCopiar(T('Copiar link (para Instagram e outros)', 'Copy link (for Instagram and others)'));
    copiar.onclick = async () => {
      try { await navigator.clipboard.writeText(msg); rotCopiar(T('Link copiado ✓', 'Link copied ✓')); }
      catch (e) { prompt(T('Copie o link:', 'Copy the link:'), url); }
      setTimeout(() => { menu.hidden = true; rotCopiar(T('Copiar link (para Instagram e outros)', 'Copy link (for Instagram and others)')); }, 1200);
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
  const protegido = (pf) => !!(pf && (pf.selo === 'oficial' || pf.selo === 'fundador'));   // @eco e fundador não podem ser denunciados
  // Perguntas de mercado do robô: regra, fonte e método no idioma de quem lê (a regra vem dos dados guardados na pergunta)
  const FONTE_EN = {
    'Preço de fechamento do dia (UTC) do Bitcoin em dólar, segundo a CoinGecko': 'Bitcoin’s daily closing price (UTC) in US dollars, per CoinGecko',
    'Fechamento oficial do índice S&P 500 (S&P Dow Jones Indices), pelo Yahoo Finance': 'Official close of the S&P 500 index (S&P Dow Jones Indices), via Yahoo Finance',
    'Fechamento oficial do índice Euro Stoxx 50 (STOXX), pelo Yahoo Finance': 'Official close of the Euro Stoxx 50 index (STOXX), via Yahoo Finance',
    'Fechamento oficial do índice Nikkei 225 (Nikkei Inc.), pelo Yahoo Finance': 'Official close of the Nikkei 225 index (Nikkei Inc.), via Yahoo Finance',
    'Fechamento oficial do Ibovespa (B3), pelo Yahoo Finance': 'Official close of the Ibovespa (B3), via Yahoo Finance' };
  const METODO_EN = 'Driftless random walk, with volatility from recent data (exponential average λ=0.94 over 1 year) and fat tails (Student’s t, 4 degrees of freedom). Recalculated every 6 hours.';
  function mercado(q) {
    let r = null;
    try { r = JSON.parse((q.descricao || '').split('[eco:')[1].replace(/\]\s*$/, '')); } catch (e) { return null; }
    if (!r || !r.prazo_dia) return null;
    const t = ECO.t, util = !String(q.chave || '').startsWith('btc');
    const d = new Date(r.prazo_dia + 'T12:00:00Z').toLocaleDateString(ECO.loc, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
    const v = new Date(q.fecha_votos).toLocaleString(ECO.loc, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const regra = [util ? t(`Vale o fechamento do último pregão até ${d}.`, `Settles on the close of the last trading session up to ${d}.`)
      : t(`Vale o preço de fechamento de ${d} (meia-noite UTC).`, `Settles on the closing price of ${d} (midnight UTC).`),
      r.tipo === 'acima' ? t('Sim se fechar acima da linha; igual ou abaixo é Não.', 'Yes if it closes above the line; equal or below is No.')
        : t('Valores iguais a um corte contam na faixa de cima.', 'Values equal to a cut-off count in the upper band.'),
      t(`A votação fecha em ${v} (no seu horário).`, `Voting closes on ${v} (your local time).`)].join(' ');
    const fonte = q.fonte && ECO.lang !== 'pt' ? ECO.tr(FONTE_EN[q.fonte] || q.fonte) : q.fonte;
    const metodo = q.eco_metodo && ECO.lang !== 'pt' && q.eco_metodo.startsWith('Passeio aleatório') ? ECO.tr(METODO_EN) : q.eco_metodo;
    return { regra, fonte, metodo };
  }
  // menu "⋯" discreto (Denunciar, Bloquear, Apagar…): itens = [[rótulo, função], …]
  function menuMais(itens) {
    itens = itens.filter(Boolean);
    if (!itens.length) return null;
    const T = (pt, e) => (window.ECO ? ECO.t(pt, e) : pt);
    const caixa = document.createElement('span'); caixa.className = 'mais';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bt-mais'; b.textContent = '⋯'; b.setAttribute('aria-label', T('Mais opções', 'More options'));
    const menu = document.createElement('div'); menu.className = 'menu-mais'; menu.hidden = true;
    for (const [rotulo, acao] of itens) {
      const x = document.createElement('button'); x.type = 'button'; x.textContent = rotulo;
      x.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); menu.hidden = true; acao(ev); };
      menu.append(x);
    }
    b.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); document.querySelectorAll('.menu-mais').forEach((m) => { if (m !== menu) m.hidden = true; }); menu.hidden = !menu.hidden; };
    document.addEventListener('click', (ev) => { if (!caixa.contains(ev.target)) menu.hidden = true; });
    caixa.append(b, menu);
    return caixa;
  }
  // foto de publicação/pergunta: no feed fica recortada; um toque abre inteira
  function fotoPub(url) {
    if (!url) return null;
    const i = document.createElement('img'); i.className = 'foto-pub'; i.loading = 'lazy'; i.alt = ''; i.src = url;
    i.onerror = () => i.remove();
    i.onclick = (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      const fundo = document.createElement('div'); fundo.className = 'foto-cheia';
      const g = document.createElement('img'); g.src = url; g.alt = ''; fundo.append(g);
      fundo.onclick = () => fundo.remove(); document.body.append(fundo);
    };
    return i;
  }
  // reduz a foto no próprio celular (lado maior até 1080 px, JPG de ~150 KB) antes de enviar: fica leve e o feed não pesa
  async function prepararFoto(arquivo) {
    if (!arquivo || !/^image\//.test(arquivo.type)) throw new Error('ECO_FOTO_TIPO');
    const img = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = URL.createObjectURL(arquivo); });
    const esc = Math.min(1, 1080 / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * esc); cv.height = Math.round(img.naturalHeight * esc);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);   // PNG transparente não fica preto
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(img.src);
    return await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.8));
  }
  async function enviarFotoPub(sb, uid, blob) {
    const caminho = `${uid}/pub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
    const { error } = await sb.storage.from('fotos').upload(caminho, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    return sb.storage.from('fotos').getPublicUrl(caminho).data.publicUrl;
  }
  // botão "📷 Foto" com miniatura e ✕ para tirar; devolve { caixa, pegar() -> Blob|null, limpar() }
  function escolherFoto() {
    const T = (pt, e) => (window.ECO ? ECO.t(pt, e) : pt);
    const caixa = document.createElement('div'); caixa.className = 'linha'; caixa.style.cssText = 'gap:8px;align-items:center';
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
    const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'lnk'; bt.style.cssText = 'font-weight:600;color:var(--brand)'; bt.textContent = T('📷 Foto', '📷 Photo');
    const prev = document.createElement('span'); prev.className = 'linha'; prev.style.gap = '6px';
    let blob = null;
    const limpar = () => { blob = null; inp.value = ''; prev.replaceChildren(); bt.hidden = false; };
    bt.onclick = () => inp.click();
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      try {
        blob = await prepararFoto(f);
        const mini = document.createElement('img'); mini.src = URL.createObjectURL(blob); mini.alt = ''; mini.style.cssText = 'width:64px;height:64px;object-fit:cover;border-radius:10px';
        const x = document.createElement('button'); x.type = 'button'; x.className = 'lnk'; x.textContent = T('✕ tirar', '✕ remove'); x.onclick = limpar;
        prev.replaceChildren(mini, x); bt.hidden = true;
      } catch (e) { limpar(); alert(T('Não deu para usar essa imagem. Tente outra (JPG ou PNG).', 'Could not use this image. Try another one (JPG or PNG).')); }
    };
    caixa.append(inp, bt, prev);
    return { caixa, pegar: () => blob, limpar };
  }
  // avaliação (1 a 5 estrelas): média e quantas notas de cada, a partir da contagem por opção
  function mediaEstrelas(porOpcao) {
    const n = (porOpcao || []).reduce((a, x) => a + Number(x), 0);
    if (!n) return null;
    return { n, media: porOpcao.reduce((a, x, i) => a + Number(x) * (i + 1), 0) / n };
  }
  function blocoMedia(porOpcao) {
    const T = (pt, e) => (window.ECO ? ECO.t(pt, e) : pt), m = mediaEstrelas(porOpcao);
    if (!m) return null;
    const caixa = document.createElement('div');
    const topo = document.createElement('div'); topo.className = 'media-estrelas';
    const b = document.createElement('b'); b.innerHTML = '<span class="ouro">★</span> ' + m.media.toLocaleString(ECO.loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const s = document.createElement('span'); s.className = 'mudo'; s.textContent = T('média de ', 'average of ') + m.n.toLocaleString(ECO.loc) + ' ' + (m.n === 1 ? T('nota', 'rating') : T('notas', 'ratings'));
    topo.append(b, s); caixa.append(topo);
    for (let i = 4; i >= 0; i--) {
      const x = Number(porOpcao[i] || 0), linha = document.createElement('div'); linha.style.cssText = 'display:grid;grid-template-columns:34px 1fr 40px;gap:8px;align-items:center;font-size:.82rem;margin-top:3px';
      linha.innerHTML = `<span>${i + 1} <span class="ouro" style="color:#f5b301">★</span></span><span style="height:8px;border-radius:99px;background:var(--bg);overflow:hidden"><i style="display:block;height:100%;width:${(x / m.n) * 100}%;background:#f5b301"></i></span><span class="mudo" style="text-align:right">${Math.round((x / m.n) * 100)}%</span>`;
      caixa.append(linha);
    }
    return caixa;
  }
  window.ECO_SOCIAL = { mediaEstrelas, blocoMedia, protegido, textoRico, carregarCurtidas, botaoCurtir, avatar, linkPerfil, selo, botaoCompartilhar, mercado, menuMais, fotoPub, escolherFoto, enviarFotoPub };
})();
