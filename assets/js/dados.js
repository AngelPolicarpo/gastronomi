/* ==========================================================================
   GastronoMi: dados da loja
   Este é o único arquivo que você precisa editar para trocar preços,
   sabores, contatos e textos de atendimento.

   Regras rápidas:
   - Textos ficam entre aspas: 'assim'. Se o texto tiver aspas simples
     dentro, use crases: `assim`.
   - Preços usam ponto, sem R$: 18.5 aparece no site como R$ 18,50.
   - Campo vazio ('') não aparece no site.
   - Não mude os valores de "id" depois que o site estiver no ar.
   ========================================================================== */
window.GASTRONOMI = {

  /* true  = mostra a faixa "Rascunho" no topo e pede ao Google para não indexar.
     false = site pronto. Mude só depois de conferir todos os dados abaixo. */
  rascunho: false,

  /* ---------- Contato ---------- */
  whatsapp: '5512997183652',              // só números, com 55 e DDD. Ex.: '5511912345678'
  instagram: '',             // só o usuário, sem @
  cidade: '',                // Ex.: 'Niterói, RJ'. Aparece na abertura e no título
  aviso: '',                 // faixa no topo. Ex.: 'Encomendas de Natal até 22 de dezembro.'

  /* Nome, CPF ou CNPJ e endereço aparecem no rodapé. */
  empresa: { nome: '', documento: '', endereco: '' },

  /* ---------- Quem faz ----------
     A seção aparece quando houver texto. Duas ou três frases verdadeiras:
     quem cozinha, desde quando, o que faz diferente.
     foto: caminho de uma foto real, na horizontal. Ex.: 'assets/img/cozinha.jpg' */
  quemFaz: { titulo: 'Quem faz', texto: '', foto: '', descricaoDaFoto: '' },

  /* ---------- Atendimento ---------- */
  atendimento: {
    entrega: 'Centro e bairros próximos. A taxa depende do endereço e é confirmada no WhatsApp.',
    retirada: 'Grátis, com horário combinado no WhatsApp.',
    horario: 'De terça a domingo, das 9h às 19h.',
    prazo: 'Peça com 1 dia de antecedência.',
  },
  pagamentos: ['Pix', 'Cartão', 'Dinheiro'],

  /* Dias e horas que o cliente pode escolher no pedido. Combine com os textos acima.
     fechado: 0 = domingo, 1 = segunda, 2 = terça ... 6 = sábado.
     fechadoEm: datas avulsas sem entrega. Ex.: ['25/12', '01/01'] */
  agenda: { antecedencia: 1, diasMostrados: 12, fechado: [1], fechadoEm: [], das: 9, ate: 19 },

  /* ---------- Cardápio ----------
     formatos: tamanhos ou embalagens. "rende" é o número de pessoas ou de
               unidades, usado para calcular o preço "por pessoa" ou "cada".
     itens: "selo" é opcional. Use só informação verdadeira.
            "titulo" abrevia o nome na seleção, "chamada" completa o título principal.   */
  cardapio: {
    empadoes: {
      nomeNoPedido: 'Empadão',
      formatos: [
        { id: 'individual', nome: 'Individual', detalhe: '1 pessoa', rende: 1 },
        { id: 'familia', nome: 'Família', detalhe: '6 pessoas', rende: 6, cadaUm: 'por pessoa' },
      ],
      itens: [
        {
          id: 'frango', chamada: 'de frango', nome: 'Frango com requeijão', titulo: 'Frango', foto: 'fatia-frango',
          descricao: 'Frango desfiado e bem temperado, com requeijão cremoso.',
          precos: { individual: 18, familia: 89 },
        },
        {
          id: 'carne-seca', chamada: 'de carne-seca', nome: 'Carne-seca', foto: 'fatia-carne-seca',
          descricao: 'Carne-seca desfiada, cebola roxa e requeijão.',
          precos: { individual: 22, familia: 109 },
        },
        {
          id: 'palmito', chamada: 'de palmito', nome: 'Palmito', foto: 'fatia-palmito', selo: 'Sem carne',
          descricao: 'Pedaços grandes de palmito em creme branco com salsinha.',
          precos: { individual: 20, familia: 99 },
        },
        {
          id: 'camarao', chamada: 'de camarão', nome: 'Camarão', foto: 'fatia-camarao',
          descricao: 'Camarões inteiros em creme de tomate e requeijão.',
          precos: { individual: 26, familia: 129 },
        },
      ],
    },
    brownies: {
      nomeNoPedido: 'Brownie',
      formatos: [
        { id: 'unidade', nome: 'Unidade', detalhe: '', rende: 1 },
        { id: 'caixa', nome: 'Caixa com 6', detalhe: '', rende: 6, cadaUm: 'cada' },
      ],
      itens: [
        {
          id: 'tradicional', nome: 'Tradicional', foto: 'brownie-tradicional',
          descricao: 'Casquinha fina por cima, chocolate denso por dentro.',
          precos: { unidade: 9, caixa: 48 },
        },
        {
          id: 'nozes', chamada: 'com nozes', nome: 'Nozes', foto: 'brownie-nozes',
          descricao: 'Nozes em pedaços grandes, por cima e no meio.',
          precos: { unidade: 11, caixa: 60 },
        },
        {
          id: 'doce-de-leite', chamada: 'doce de leite', nome: 'Doce de leite', foto: 'brownie-doce-de-leite',
          descricao: 'Coberto com doce de leite cremoso.',
          precos: { unidade: 11, caixa: 60 },
        },
      ],
    },
  },

  /* ---------- Combo ----------
     Cada empadão família junto de uma caixa de brownies desconta este valor.
     desconto: 0 desliga o combo. */
  combo: { empadao: 'familia', brownie: 'caixa', desconto: 10 },

  /* ---------- Dúvidas ---------- */
  duvidas: [
    { p: 'Com quanta antecedência preciso pedir?', r: 'Peça com 1 dia de antecedência. Para festas, com 5 dias.' },
    { p: 'Vocês entregam no meu bairro?', r: 'Entregamos no Centro e em bairros próximos. Mande seu endereço no pedido e confirmamos a taxa no WhatsApp antes de fechar.' },
    { p: 'Como faço o pagamento?', r: 'Por Pix, cartão ou dinheiro. Você combina na conversa, depois que o pedido for confirmado.' },
    { p: 'Como aqueço o empadão?', r: 'No forno a 180 °C: cerca de 10 minutos para o individual e 20 minutos para o família. Evite o micro-ondas, que amolece a massa.' },
    { p: 'Posso congelar?', r: 'Sim, bem embalado, por até 30 dias. Descongele na geladeira antes de levar ao forno.' },
    { p: 'Quais são os alergênicos?', r: 'Empadões e brownies levam trigo, leite e ovos. O empadão de camarão leva crustáceo, e o brownie de nozes leva nozes. Se você tem alergia, avise antes de pedir.' },
  ],

  /* ---------- Depoimentos ----------
     A seção só aparece quando houver pelo menos um. Use apenas depoimentos
     reais e autorizados. Modelo:
     { texto: 'O que a pessoa escreveu.', nome: 'Nome', detalhe: 'Bairro' }, */
  depoimentos: [],
};
