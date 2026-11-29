const form = document.getElementById('form');
const lista = document.getElementById('lista');
const msg = document.getElementById('msg');

const FAIXAS_NOTA = [[8, 'alta'], [6, 'media'], [0, 'baixa']];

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

// Cria o botão Excluir de um card, que pede confirmação antes de remover e recarrega a lista.
function criarBotaoExcluir(id) {
  const acoes = criarElemento('div', 'acoes');
  const btn = criarElemento('button', 'btn-excluir', 'Excluir');
  btn.onclick = async () => {
    if (!confirm('Excluir esta avaliação?')) return;
    await chamarApi(`/${id}`, 'DELETE');
    carregarAvaliacoes();
  };
  acoes.append(btn);
  return acoes;
}

// Cria o card HTML de uma avaliação, com nome, dados, nota, texto e botão excluir.
function criarCard(item) {
  const meta = [item.marca, formatarData(item.quando), item.local, formatarValor(item.valor)].filter(Boolean).join(' · ');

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

// Cria a mensagem exibida quando ainda não há nenhuma avaliação cadastrada.
function criarEstadoVazio() {
  const p = criarElemento('p', 'vazio');
  p.innerHTML = '<strong>🍇</strong>Nenhuma avaliação ainda. Registre o primeiro vinho acima.';
  return p;
}

// Busca todas as avaliações na API e as exibe na lista, ou a mensagem de lista vazia.
async function carregarAvaliacoes() {
  const { json: itens } = await chamarApi();
  const conteudo = itens.length ? itens.map(criarCard) : [criarEstadoVazio()];
  lista.replaceChildren(...conteudo);
}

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
