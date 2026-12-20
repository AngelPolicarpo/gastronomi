/* GastronoMi: cardápio, pedido e mensagem do WhatsApp. Dados em dados.js. */
(() => {
  'use strict';

  const D = window.GASTRONOMI;
  if (!D) return;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const reais = (v) => moeda.format(v).replace(/\s/g, '\u00a0');
  const el = (tag, props = {}, ...filhos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...filhos.filter((f) => f !== null && f !== undefined && f !== false));
    return n;
  };

  const imagem = (nome, { sizes, alt = '' }) => {
    const fontes = tipo => [800, 1600].map(l => `assets/img/${nome}-${l}.${tipo} ${l}w`).join(', ');
    return el('picture', {},
      el('source', { type: 'image/avif', sizes, srcset: fontes('avif') }),
      el('img', { alt, width: 1600, height: 1240, sizes, srcset: fontes('webp'), src: `assets/img/${nome}-800.webp`, decoding: 'async' }));
  };

  /* ---------- WhatsApp ---------- */
  const numero = String(D.whatsapp ?? '').replace(/\D/g, '');
  /* Sem número cadastrado, o WhatsApp abre e deixa escolher o contato. */
  const linkWhats = (texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  $$('[data-whats]').forEach((a) => { a.href = linkWhats(a.dataset.whats); });

  /* ---------- Pedido ---------- */
  const CHAVE = 'gastronomi:pedido';
  const id = (...partes) => partes.join('/');
  const ler = (chave) => {
    const [secao, itemId, formatoId] = chave.split('/');
    const s = D.cardapio[secao];
    const item = s?.itens.find((i) => i.id === itemId);
    const formato = s?.formatos.find((f) => f.id === formatoId);
    const preco = item?.precos[formatoId];
    return formato && typeof preco === 'number' ? { chave, secao, s, item, formato, preco } : null;
  };

  const pedido = new Map();
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    for (const [chave, qtd] of salvo) {
      // Ignora itens que saíram do cardápio desde a última visita.
      if (ler(chave) && Number.isInteger(qtd) && qtd > 0) pedido.set(chave, Math.min(qtd, 99));
    }
  } catch { /* sem armazenamento ou dado inválido: começa vazio */ }

  const ouvintes = [];
  const mudar = (chave, qtd) => {
    if (qtd > 0) pedido.set(chave, Math.min(qtd, 99)); else pedido.delete(chave);
    try { localStorage.setItem(CHAVE, JSON.stringify([...pedido])); } catch { /* segue sem salvar */ }
    ouvintes.forEach((f) => f());
  };
  const linhas = () => [...pedido].map(([chave, qtd]) => ({ ...ler(chave), qtd }));
  const contar = () => [...pedido.values()].reduce((t, q) => t + q, 0);
  const nomeDe = (l) => `${l.s.nomeNoPedido} ${l.item.nome}, ${l.formato.nome}`;
  const detalhar = (f) => [f.nome, f.detalhe].filter(Boolean).join(', ');

  /* Combo: cada empadão família junto de uma caixa de brownies vale um desconto. */
  const combo = D.combo?.desconto > 0 ? D.combo : null;
  const quantos = (secao, formatoId) => linhas().filter((l) => l.secao === secao && l.formato.id === formatoId).reduce((t, l) => t + l.qtd, 0);
  const pares = () => (combo ? Math.min(quantos('empadoes', combo.empadao), quantos('brownies', combo.brownie)) : 0);
  const desconto = () => pares() * (combo?.desconto ?? 0);
  const total = () => linhas().reduce((t, l) => t + l.preco * l.qtd, 0) - desconto();

  const anuncio = $('[data-anuncio]');
  const anunciar = (msg) => { anuncio.textContent = ''; requestAnimationFrame(() => { anuncio.textContent = msg; }); };

  /* Quantidades na sacola. O último clique em menos remove a linha. */
  const controle = (chave, nome) => {
    const passo = (d) => {
      const nova = (pedido.get(chave) ?? 0) + d;
      mudar(chave, nova);
      anunciar(nova > 0 ? `${nome}: ${nova} no pedido` : `${nome} saiu do pedido`);
    };
    const menos = el('button', { type: 'button', class: 'qtd__botao qtd__botao--menos', 'aria-label': `Tirar 1 de ${nome}`, onclick: () => passo(-1) });
    const mais = el('button', { type: 'button', class: 'qtd__botao', onclick: () => passo(1) });
    menos.innerHTML = '<svg aria-hidden="true"><use href="#menos"/></svg>';
    mais.innerHTML = '<svg aria-hidden="true"><use href="#mais"/></svg>';
    const valor = el('span', { class: 'qtd__valor' });
    const raiz = el('div', { class: 'qtd' }, menos, valor, mais);
    const atualizar = () => {
      const q = pedido.get(chave) ?? 0;
      valor.textContent = q;
      mais.disabled = q >= 99;
      mais.setAttribute('aria-label', q === 0 ? `Adicionar ${nome}` : `Pôr mais 1 de ${nome}`);
    };
    atualizar();
    return { raiz, atualizar };
  };

  /* O mesmo seletor atende à navegação, ao gesto de arrastar e ao pedido. */
  const { empadoes, brownies } = D.cardapio;
  const redondo = v => reais(v).replace(',00', '');
  const curto = item => item.titulo ?? item.nome;
  const amostra = l => el('div', { class: 'amostra' }, imagem(l.item.foto, { sizes: '5rem' }));
  const barra = $('[data-barra]');
  function montarCardapio() {
    const secaoDoLink = { '#recheios': 'empadoes', '#brownies': 'brownies' };
    const foto = $('[data-destaque]');
    const inteiro = $('.tabua', foto);
    const lista = $('[data-lista]');
    const formatos = $('[data-formatos]');
    const menos = $('[data-menos]');
    const mais = $('[data-mais]');
    const adicionar = $('[data-adicionar]');
    const topo = $('[data-topo]');
    const links = $$('a', $('#navegacao'));
    let secao, grupo, item, formato, indice, quantidade, timer;
    const chave = () => id(secao, item.id, formato.id);
    const maximo = () => 99 - (pedido.get(chave()) ?? 0);

    function atualizarCompra() {
      quantidade = Math.max(1, Math.min(maximo(), quantidade));
      $('[data-unidades]').value = quantidade;
      menos.disabled = quantidade === 1;
      mais.disabled = quantidade >= maximo();
      adicionar.disabled = !maximo();
      $('span', adicionar).textContent = !maximo() ? 'Limite atingido'
        : quantidade > 1 ? `Adicionar · ${reais(item.precos[formato.id] * quantidade)}` : 'Adicionar ao pedido';
    }

    menos.addEventListener('click', () => { quantidade--; atualizarCompra(); });
    mais.addEventListener('click', () => { quantidade++; atualizarCompra(); });
    adicionar.addEventListener('click', () => {
      const k = chave();
      const nome = nomeDe({ s: grupo, item, formato });
      mudar(k, (pedido.get(k) ?? 0) + quantidade);
      anunciar(`${nome} adicionado. Total: ${reais(total())}`);
      quantidade = 1;
      atualizarCompra();
      barra.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => { if (!barra.matches(':focus, :hover')) barra.hidden = true; }, 4500);
    });
    barra.addEventListener('blur', () => { barra.hidden = true; });
    barra.addEventListener('pointerleave', () => { if (!barra.matches(':focus')) barra.hidden = true; });
    ouvintes.push(atualizarCompra);

    const posicoes = { empadoes: 0, brownies: 0 };
    const tamanhos = {};
    function mostrarTamanhos() {
      const disponiveis = grupo.formatos.filter(f => Number.isFinite(item.precos[f.id]));
      formato = disponiveis.find(f => f.id === tamanhos[secao]) ?? disponiveis[0];
      formatos.replaceChildren(...disponiveis.map(f => {
        const preco = item.precos[f.id];
        const radio = el('input', {
          type: 'radio', name: 'tamanho', value: f.id, checked: f === formato,
          onchange: () => {
            formato = f;
            tamanhos[secao] = f.id;
            atualizarCompra();
          },
        });
        const detalhe = f.detalhe || (f.rende > 1 ? `${reais(preco / f.rende)} cada` : '1 brownie');
        const porPessoa = f.detalhe && f.rende > 1 ? `${reais(preco / f.rende)} por pessoa` : null;
        return el('label', { class: 'formato', title: porPessoa }, radio,
          el('span', {}, f.nome, el('small', {}, detalhe)), el('b', {}, redondo(preco)));
      }));
    }

    function escolher(i) {
      indice = posicoes[secao] = (i + grupo.itens.length) % grupo.itens.length;
      item = grupo.itens[indice];
      quantidade = 1;
      barra.hidden = true;
      const sabor = item.chamada ?? curto(item).toLowerCase();
      $('[data-produto]').textContent = grupo.nomeNoPedido;
      $('[data-sabor]').textContent = sabor;
      $('[data-sabor]').dataset.item = item.id;
      $('h1').classList.toggle('longo', sabor.length > 10);
      $('[data-descricao]').textContent = [item.descricao, item.selo].filter(Boolean).join(' ');
      const prato = secao === 'empadoes' && item.id === 'frango' ? inteiro : el('div', { class: 'tabua fatia' },
        el('img', { src: 'assets/img/tabua-768.webp', srcset: 'assets/img/tabua-768.webp 768w, assets/img/tabua-1536.webp 1536w', sizes: '(max-width: 50rem) 90vw, 46vw', alt: '', width: 768, height: 512 }),
        imagem(item.foto, { sizes: '(max-width: 50rem) 80vw, 38vw', alt: `${grupo.nomeNoPedido} ${sabor}` }));
      if (prato !== $('.tabua', foto)) $('.tabua', foto).replaceWith(prato);
      Array.from(lista.children).forEach((botao, j) => botao.setAttribute('aria-pressed', String(j === indice)));
      mostrarTamanhos();
      atualizarCompra();
    }

    function mudarSecao(nome) {
      if (secao === nome) return;
      secao = nome;
      grupo = D.cardapio[secao];
      lista.replaceChildren(...grupo.itens.map((produto, i) =>
        el('button', { class: 'sabor', type: 'button', onclick: () => escolher(i) },
          imagem(produto.foto, { sizes: '4.5rem' }), curto(produto))));
      escolher(posicoes[secao]);
    }
    $('[data-anterior]').addEventListener('click', () => escolher(indice - 1));
    $('[data-proximo]').addEventListener('click', () => escolher(indice + 1));
    lista.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      escolher(indice + (e.key === 'ArrowRight' ? 1 : -1));
      lista.children[indice].focus({ preventScroll: true });
    });
    let toque;
    foto.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      toque = e;
      foto.setPointerCapture(e.pointerId);
    });
    foto.addEventListener('pointercancel', () => { toque = null; });
    foto.addEventListener('pointerup', e => {
      if (e.pointerId !== toque?.pointerId) return;
      const dx = e.clientX - toque.clientX;
      if (Math.abs(dx) > Math.max(40, Math.abs(e.clientY - toque.clientY))) escolher(indice + (dx < 0 ? 1 : -1));
      toque = null;
    });

    const festas = $('#festas'), duvidas = $('#duvidas');
    function marcarTopo() {
      topo.classList.toggle('compacto', scrollY > 24);
      const limiar = topo.offsetHeight + 20;
      const destino = duvidas.getBoundingClientRect().top <= limiar || innerHeight + scrollY >= document.documentElement.scrollHeight - 2
        ? '#duvidas' : festas.getBoundingClientRect().top <= limiar ? '#festas' : null;
      for (const a of links) {
        const ativo = destino ? a.hash === destino : secaoDoLink[a.hash] === secao;
        if (ativo) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      }
    }
    function abrirCategoria(hash) {
      mudarSecao(secaoDoLink[hash]);
      window.scrollTo({ top: 0 });
      marcarTopo();
    }
    for (const a of links) {
      if (!secaoDoLink[a.hash]) continue;
      a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (location.hash !== a.hash) history.pushState(null, '', a.hash);
        abrirCategoria(a.hash);
      });
    }
    window.addEventListener('hashchange', () => {
      if (secaoDoLink[location.hash]) abrirCategoria(location.hash);
      else if (!location.hash) abrirCategoria('#recheios');
    });
    window.addEventListener('scroll', marcarTopo, { passive: true });
    window.addEventListener('resize', marcarTopo);
    mudarSecao(secaoDoLink[location.hash] ?? 'empadoes');
    $('[data-compra]').hidden = $('[data-sabores]').hidden = false;
    marcarTopo();
  }
  montarCardapio();

  if (combo) {
    const titulo = $('[data-combo-titulo]');
    const intro = $('[data-combo-intro]');
    ouvintes.push(() => {
      titulo.textContent = desconto() ? `Você economizou ${redondo(desconto())}` : `${redondo(combo.desconto)} de desconto`;
      intro.textContent = 'Empadão família + caixa com 6 brownies.';
    });
    $('[data-combo]').hidden = false;
  }

  /* ---------- Atendimento, dúvidas, depoimentos ---------- */
  $$('[data-atendimento]').forEach((n) => { n.textContent = D.atendimento[n.dataset.atendimento] ?? ''; });
  $$('[data-pagamentos]').forEach((n) => {
    n.textContent = `${new Intl.ListFormat('pt-BR', { type: 'conjunction' })
      .format(D.pagamentos.map((p, i) => (i === 0 || p === 'Pix' ? p : p.toLowerCase())))}.`;
  });
  $('[data-duvidas]')?.append(...D.duvidas.map(({ p, r }) =>
    el('details', { class: 'duvida' }, el('summary', {}, p), el('p', {}, r))));

  const depo = $('[data-depoimentos]');
  if (depo && D.depoimentos.length) {
    $('[data-depoimentos-lista]', depo).append(...D.depoimentos.map((d) =>
      el('li', {}, el('blockquote', {}, d.texto), el('p', { class: 'depoimentos__autor' }, [d.nome, d.detalhe].filter(Boolean).join(', ')))));
    depo.hidden = false;
  }

  const ig = $('[data-instagram]');
  if (ig && D.instagram) {
    ig.href = `https://www.instagram.com/${D.instagram.replace(/^@/, '')}/`;
    ig.closest('[hidden]')?.removeAttribute('hidden');
  }

  if (D.cidade) {
    $('[data-cidade]').textContent = ` Entregamos em ${D.cidade}.`;
    document.title = `${document.title} em ${D.cidade}`;
  }
  if (D.aviso) $('[data-rascunho]').before(el('p', { class: 'faixa' }, D.aviso));
  const dadosEmpresa = Object.values(D.empresa ?? {}).filter(Boolean).join(', ');
  if (dadosEmpresa) { const e = $('[data-empresa]'); e.textContent = `${dadosEmpresa}.`; e.hidden = false; }
  if (D.quemFaz?.texto) {
    const q = $('[data-quem]');
    $('h2', q).textContent = D.quemFaz.titulo;
    $('[data-quem-texto]', q).textContent = D.quemFaz.texto;
    if (D.quemFaz.foto) $('[data-quem-foto]', q).append(el('img', { src: D.quemFaz.foto, alt: D.quemFaz.descricaoDaFoto ?? '', loading: 'lazy' }));
    else $('[data-quem-foto]', q).remove();
    q.hidden = false;
  }

  /* ---------- Gaveta do pedido ---------- */
  const gaveta = $('[data-gaveta]');
  const form = $('[data-form]');
  const sugestao = $('[data-sugestao]', form);
  const aviso = $('[data-enviado]', form);
  const campo = (nome) => form.elements.namedItem(nome);

  $('[data-pagamento-opcoes]', form).append(...D.pagamentos.map((p, i) =>
    el('label', { class: 'opcao' }, el('input', { type: 'radio', name: 'pagamento', value: p, checked: i === 0 }), el('span', {}, p))));

  /* Dias em que dá para receber: respeita a antecedência e os dias fechados. */
  const dias = [];
  {
    const a = D.agenda;
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + a.antecedencia);
    const f = (d2, o) => d2.toLocaleDateString('pt-BR', o).replace('.', '');
    const fechado = (x) => a.fechado.includes(x.getDay()) || a.fechadoEm?.includes(f(x, { day: '2-digit', month: '2-digit' }));
    for (let i = 0; i < 60 && dias.length < a.diasMostrados; i++, d.setDate(d.getDate() + 1)) {
      if (!fechado(d)) dias.push(new Date(d));
    }
    $('[data-dias]', form).append(...dias.map((x) => {
      const dm = f(x, { day: '2-digit', month: '2-digit' });
      return el('label', { class: 'opcao' },
        el('input', { type: 'radio', name: 'dia', value: `${f(x, { weekday: 'long' })}, ${dm}`, 'aria-label': `${f(x, { weekday: 'long' })}, ${f(x, { day: 'numeric', month: 'long' })}` }),
        el('span', { 'aria-hidden': 'true' }, f(x, { weekday: 'short' }), el('b', {}, dm)));
    }));
    for (let h = a.das; h <= a.ate; h++) $('[data-horas]', form).append(el('option', { value: `${h}h`, selected: h === 11 }, `${h}h`));
  }

  /* Linhas do pedido: uma por sabor e tamanho, sem redesenhar as que já estão lá. */
  const abertas = new Map();
  const desenharLinhas = (atuais) => {
    const lista = $('[data-linhas]', form);
    for (const [chave, l] of abertas) {
      if (pedido.has(chave)) continue;
      const tinhaFoco = l.li.contains(document.activeElement);
      const vizinha = l.li.nextElementSibling ?? l.li.previousElementSibling;
      l.li.remove(); abertas.delete(chave);
      if (tinhaFoco) (vizinha ? $('.qtd__botao', vizinha) : $('#gaveta-titulo')).focus();
    }
    for (const l of atuais) {
      if (!abertas.has(l.chave)) {
        const ctrl = controle(l.chave, nomeDe(l));
        const valor = el('p', { class: 'linha__valor' });
        const li = el('li', { class: 'linha' }, amostra(l),
          el('p', { class: 'linha__nome' }, l.item.nome), valor,
          el('p', { class: 'linha__tamanho' }, l.secao === 'brownies' ? `Brownie, ${detalhar(l.formato).toLowerCase()}` : detalhar(l.formato)), ctrl.raiz);
        abertas.set(l.chave, { li, ctrl, valor });
        lista.append(li);
      }
      const { ctrl, valor } = abertas.get(l.chave);
      ctrl.atualizar();
      valor.textContent = reais(l.preco * l.qtd);
    }
  };

  const desenharPedido = () => {
    const atuais = linhas();
    const n = contar();
    const t = reais(total());
    $$('[data-total]').forEach((x) => { x.textContent = t; });
    $$('[data-so-cheio]').forEach((x) => { x.hidden = n === 0; });
    $$('[data-so-vazio]').forEach((x) => { x.hidden = n > 0; });
    $('[data-quantidade]').textContent = n;
    $('.topo__pedido').setAttribute('aria-label', n ? `Ver pedido, ${n} ${n === 1 ? 'item' : 'itens'}, ${t}` : 'Meu pedido, vazio');
    $$('[data-contador-texto]').forEach((x) => { x.textContent = n === 1 ? '1 item' : `${n} itens`; });
    $('[data-desconto]', form).textContent = `−\u00a0${reais(desconto())}`;
    $('[data-linha-desconto]', form).hidden = desconto() === 0;
    if (!n) barra.hidden = true;
    aviso.hidden = true;
    desenharLinhas(atuais);
    sugerir(atuais);
  };

  /* Sugestão: o que falta para fechar o combo; sem empadão família, um brownie avulso. */
  const sugerir = (atuais) => {
    const primeiro = (secao, formatoId) => D.cardapio[secao].itens.map((i) => ler(id(secao, i.id, formatoId))).find(Boolean);
    const tem = (secao) => atuais.some((l) => l.secao === secao);
    let alvo = null;
    let fecha = false;
    if (combo && atuais.length) {
      const [e, b] = [quantos('empadoes', combo.empadao), quantos('brownies', combo.brownie)];
      if (e > b) alvo = primeiro('brownies', combo.brownie);
      else if (b > e) alvo = primeiro('empadoes', combo.empadao);
      fecha = Boolean(alvo);
    }
    if (!alvo && tem('empadoes') && !tem('brownies')) alvo = primeiro('brownies', D.cardapio.brownies.formatos[0].id);
    if (alvo && pedido.get(alvo.chave) === 99) alvo = null;
    sugestao.hidden = !alvo;
    if (!alvo) return;
    const doce = alvo.secao === 'brownies';
    const oque = `${alvo.s.nomeNoPedido} ${alvo.item.nome.toLowerCase()}, ${alvo.formato.nome.toLowerCase()}`;
    sugestao.replaceChildren(
      el('p', {}, fecha
        ? `${oque}: de ${reais(alvo.preco)} por ${reais(alvo.preco - combo.desconto)} no combo.`
        : `${doce ? 'E a sobremesa? ' : ''}${oque}, por ${reais(alvo.preco)}.`),
      el('button', {
        type: 'button', class: 'botao', 'aria-label': `Adicionar ${nomeDe(alvo)} ao pedido`,
        onclick: () => {
          mudar(alvo.chave, (pedido.get(alvo.chave) ?? 0) + 1);
          anunciar(`${nomeDe(alvo)} no pedido. Total: ${reais(total())}`);
          $('.qtd__botao:last-child', abertas.get(alvo.chave).li).focus();
        },
      }, 'Adicionar'));
  };
  ouvintes.push(desenharPedido);
  ouvintes.forEach((f) => f());

  /* Abrir e fechar */
  const abrir = () => {
    /* A página atrás trava (site.css); esta medida evita que ela pule sem a barra de rolagem. */
    const raiz = document.documentElement;
    raiz.style.setProperty('--rolagem', `${innerWidth - raiz.clientWidth}px`);
    barra.hidden = true;
    if (!gaveta.open) gaveta.showModal();
    form.scrollTop = 0;
    $('.gaveta__corpo').scrollTop = 0;
    $('#gaveta-titulo').focus({ preventScroll: true });
  };
  $$('[data-abrir-pedido]').forEach((b) => b.addEventListener('click', abrir));
  $$('[data-fechar]', gaveta).forEach((b) => b.addEventListener('click', () => gaveta.close()));
  gaveta.addEventListener('click', (e) => { if (e.target === gaveta) gaveta.close(); });

  /* Entrega pede endereço; retirada, não. */
  const blocoEndereco = $('[data-endereco]', form);
  const ehEntrega = () => campo('modo').value === 'entrega';
  const atualizarModo = () => { blocoEndereco.hidden = !ehEntrega(); };
  $$('input[name="modo"]', form).forEach((r) => r.addEventListener('change', atualizarModo));
  atualizarModo();

  const erro = (nome, msg) => {
    const c = nome === 'dia' ? $('input[name="dia"]', form) : campo(nome);
    const p = $(`#erro-${nome}`, form);
    p.textContent = msg;
    p.hidden = !msg;
    if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    return msg ? c : null;
  };
  ['nome', 'endereco'].forEach((n) => campo(n).addEventListener('input', () => erro(n, '')));
  $('[data-dias]', form).addEventListener('change', () => erro('dia', ''));

  const montarMensagem = () => {
    const v = (n) => campo(n).value.trim();
    const grupos = new Map();
    for (const l of linhas()) {
      const g = `${l.s.nomeNoPedido} ${l.formato.nome}`;
      if (!grupos.has(g)) grupos.set(g, []);
      grupos.get(g).push(`${l.qtd}x ${l.item.nome}: ${reais(l.preco * l.qtd)}`);
    }
    const partes = ['Olá, GastronoMi! Quero fazer um pedido:'];
    for (const [g, itens] of grupos) partes.push(`*${g}*\n${itens.join('\n')}`);
    if (desconto()) partes.push(`Desconto do combo: -${reais(desconto())}`);
    partes.push(`*Total dos itens: ${reais(total())}*${ehEntrega() ? '\nTaxa de entrega a combinar' : ''}`);
    partes.push([
      `Nome: ${v('nome')}`,
      ehEntrega() ? `Entrega em: ${v('endereco')}` : 'Vou retirar',
      `Para quando: ${v('dia')}, a partir das ${v('hora')}`,
      `Pagamento: ${campo('pagamento').value}`,
      v('obs') && `Observação: ${v('obs')}`,
    ].filter(Boolean).join('\n'));
    return partes.join('\n\n').replace(/\u00a0/g, ' ');
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pedido.size) return;
    const vazioEm = (n) => !campo(n).value.trim();
    const primeiro = [
      erro('nome', vazioEm('nome') ? 'Escreva seu nome.' : ''),
      erro('endereco', ehEntrega() && vazioEm('endereco') ? 'Escreva o endereço da entrega, com o bairro.' : ''),
      erro('dia', vazioEm('dia') ? 'Escolha o dia.' : ''),
    ].find(Boolean);
    if (primeiro) { primeiro.focus(); return; }
    const url = linkWhats(montarMensagem());
    const aba = window.open(url, '_blank');
    if (aba) aba.opener = null; else window.location.href = url;
    aviso.hidden = false;
    aviso.focus();
  });
  $('[data-esvaziar]', form).addEventListener('click', () => {
    [...pedido.keys()].forEach((k) => pedido.delete(k));
    mudar('', 0);
    anunciar('Pedido vazio');
    $('#gaveta-titulo').focus();
  });

  /* ---------- Rascunho ou publicado ---------- */
  if (D.rascunho) {
    $('[data-rascunho]').textContent = 'Rascunho: preços, contatos e respostas são exemplos.';
    $('[data-rascunho]').hidden = false;
    document.head.append(el('meta', { name: 'robots', content: 'noindex' }));
  } else {
    const ld = el('script', { type: 'application/ld+json' });
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FoodEstablishment',
      name: 'GastronoMi',
      description: $('meta[name="description"]').content,
      servesCuisine: ['Empadão', 'Brownie'],
      areaServed: D.cidade || undefined,
      currenciesAccepted: 'BRL',
      telephone: numero ? `+${numero}` : undefined,
      sameAs: D.instagram ? [ig.href] : undefined,
      hasMenu: {
        '@type': 'Menu',
        hasMenuSection: Object.values(D.cardapio).map((s) => ({
          '@type': 'MenuSection',
          name: s.nomeNoPedido,
          hasMenuItem: s.itens.map((i) => ({
            '@type': 'MenuItem', name: i.nome, description: i.descricao,
            offers: s.formatos.filter((f) => typeof i.precos[f.id] === 'number').map((f) => ({
              '@type': 'Offer', name: f.nome, price: i.precos[f.id], priceCurrency: 'BRL',
            })),
          })),
        })),
      },
    });
    document.head.append(ld);
  }
})();
