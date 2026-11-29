const form = document.getElementById('form');
const lista = document.getElementById('lista');
const msg = document.getElementById('msg');
const pesquisa = document.getElementById('pesquisa');
const modal = document.getElementById('modal');
const cancelarExcluir = document.getElementById('cancelar-excluir');
const confirmarExcluir = document.getElementById('confirmar-excluir');

const FAIXAS_NOTA = [[8, 'alta'], [6, 'media'], [0, 'baixa']];
let avaliacoes = [];
let idParaExcluir = null;

// Retorna a data de hoje no formato AAAA-MM-DD.
const dataDeHoje = () => new Date().toISOString().slice(0, 10);

// Converte uma data AAAA-MM-DD para o formato DD/MM/AAAA.
const formatarData = (iso) => iso.split('-').reverse().join('/');

// Formata um número como moeda brasileira (R$), ou retorna texto vazio se não houver valor.
const formatarValor = (valor) => (valor == null ? '' : valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

// Retorna a classe visual (alta, media ou baixa) correspondente à nota.
const obterClasseNota = (nota) => FAIXAS_NOTA.find(([min]) => nota >= min)[1];

// Cria um elemento HTML com classe CSS e texto já definidos.
const criarElemento = (tag, className = '', conteudo = '') => Object.assign(document.createElement(tag), { className, textContent: conteudo });

// Remove acentos e converte o texto para minúsculas para comparar sem sensibilidade.
const normalizar = (valor) => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Retorna o texto pesquisável de uma avaliação: nome, marca, uva e local.
const textoPesquisavel = (item) => normalizar([item.nome, item.marca, item.uva, item.local].join(' '));

// Verifica se a avaliação possui o termo digitado em qualquer campo pesquisável.
const correspondePesquisa = (item, termo) => textoPesquisavel(item).includes(termo);

// Envia uma requisição para a API de avaliações e retorna se deu certo e a resposta em JSON.
async function chamarApi(caminho = '', metodo = 'GET', corpo) {
  const res = await fetch(`/api/avaliacoes${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo && JSON.stringify(corpo),
  });
  return { ok: res.ok, json: await res.json() };
}

// Limpa os campos do formulário e volta a data para hoje.
function resetarFormulario() {
  form.reset();
  form.quando.value = dataDeHoje();
}

// Abre o modal de confirmação guardando o id da avaliação a ser excluída.
function abrirModalExcluir(id) {
  idParaExcluir = id;
  modal.hidden = false;
  cancelarExcluir.focus();
}

// Fecha o modal de confirmação e limpa o id guardado.
function fecharModalExcluir() {
  modal.hidden = true;
  idParaExcluir = null;
}

// Exclui a avaliação confirmada e recarrega a lista.
async function confirmarExclusao() {
  await chamarApi(`/${idParaExcluir}`, 'DELETE');
  fecharModalExcluir();
  carregarAvaliacoes();
}

// Cria o botão Excluir de um card, que abre o modal de confirmação antes de remover.
function criarBotaoExcluir(id) {
  const acoes = criarElemento('div', 'acoes');
  const btn = criarElemento('button', 'btn-excluir', 'Excluir');
  btn.onclick = () => abrirModalExcluir(id);
  acoes.append(btn);
  return acoes;
}

// Cria o card HTML de uma avaliação, com nome, dados, nota, texto e botão excluir.
function criarCard(item) {
  const meta = [item.marca, item.uva, formatarData(item.quando), item.local, formatarValor(item.valor)].filter(Boolean).join(' · ');

  const notaEl = criarElemento('div', 'nota', item.nota);
  notaEl.append(criarElemento('small', '', 'de 10'));

  const info = criarElemento('div');
  info.append(criarElemento('h3', '', item.nome), criarElemento('div', 'meta', meta));

  const topo = criarElemento('div', 'card-top');
  topo.append(info, notaEl);

  const card = criarElemento('article', `card ${obterClasseNota(item.nota)}`);
  card.append(topo);
  if (item.texto) card.append(criarElemento('p', 'texto', item.texto));
  card.append(criarBotaoExcluir(item.id));
  return card;
}

// Cria a mensagem exibida quando não há avaliações para o filtro atual.
function criarEstadoVazio() {
  const p = criarElemento('p', 'vazio');
  p.innerHTML = '<strong>🍇</strong>Nenhuma avaliação encontrada.';
  return p;
}

// Filtra as avaliações pelo termo digitado e as exibe na lista, ou a mensagem de lista vazia.
function renderizarAvaliacoes() {
  const termo = normalizar(pesquisa.value.trim());
  const filtradas = termo ? avaliacoes.filter((item) => correspondePesquisa(item, termo)) : avaliacoes;
  const conteudo = filtradas.length ? filtradas.map(criarCard) : [criarEstadoVazio()];
  lista.replaceChildren(...conteudo);
}

// Busca todas as avaliações na API e atualiza a lista na tela.
async function carregarAvaliacoes() {
  const { json: itens } = await chamarApi();
  avaliacoes = itens;
  renderizarAvaliacoes();
}

pesquisa.addEventListener('input', renderizarAvaliacoes);
cancelarExcluir.addEventListener('click', fecharModalExcluir);
confirmarExcluir.addEventListener('click', confirmarExclusao);
modal.addEventListener('click', (e) => {
  if (e.target === modal) fecharModalExcluir();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.textContent = '';

  const { ok, json } = await chamarApi('', 'POST', Object.fromEntries(new FormData(form)));
  if (!ok) {
    msg.textContent = json.erro || 'Erro ao salvar.';
    return;
  }

  resetarFormulario();
  carregarAvaliacoes();
});

resetarFormulario();
carregarAvaliacoes();
