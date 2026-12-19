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
        const s = document.createElement('span'); s.className = 'mencao'; s.textContent = p.replace(/\.+$/, ''); frag.append(s);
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

  // botão ♥ com a contagem; sem login, só mostra a contagem
  function botaoCurtir(sb, postId, info, euId) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'curtir';
    const pinta = () => {
      b.classList.toggle('minha', info.minha);
      b.textContent = (info.minha ? '♥' : '♡') + (info.n ? ' ' + info.n : '');
      b.title = info.minha ? T('Descurtir', 'Unlike') : T('Curtir', 'Like');
      b.setAttribute('aria-pressed', info.minha ? 'true' : 'false');
    };
    pinta();
    if (!euId) { b.disabled = true; b.title = T('Entre para curtir', 'Sign in to like'); return b; }
    b.onclick = async () => {
      b.disabled = true;
      const antes = { ...info };
      info.minha = !info.minha; info.n += info.minha ? 1 : -1; pinta();   // muda na hora; desfaz se o banco recusar
      const { error } = antes.minha
        ? await sb.from('curtidas').delete().eq('post', postId).eq('usuario', euId)
        : await sb.from('curtidas').insert({ post: postId, usuario: euId });
      if (error && !/duplicate/i.test(error.message || '')) { Object.assign(info, antes); pinta(); }
      b.disabled = false;
    };
    return b;
  }

  window.ECO_SOCIAL = { textoRico, carregarCurtidas, botaoCurtir };
})();
