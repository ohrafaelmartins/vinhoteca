const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const DB = process.env.DB_FILE || path.join(__dirname, 'data', 'avaliacoes.json');
const MAX_BODY = 100000;
const ID_ROUTE = /^\/api\/avaliacoes\/([\w-]+)$/;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
};

// Retorna a data de hoje no formato AAAA-MM-DD.
const dataDeHoje = () => new Date().toISOString().slice(0, 10);

// Remove espaços extras de um valor e o converte para texto.
const textoLimpo = (valor) => String(valor || '').trim();

// Indica se um valor é considerado ausente (vazio, nulo ou indefinido).
const valorAusente = (valor) => [undefined, null, ''].includes(valor);

// Verifica se o campo nome da avaliação foi preenchido.
const nomeEhValido = (b) => textoLimpo(b.nome) !== '';

// Verifica se a nota é um número entre 0 e 10.
const notaEhValida = (nota) => Number.isFinite(nota) && nota >= 0 && nota <= 10;

// Verifica se o valor pago é ausente ou um número não negativo.
const valorEhValido = (valor) => valor === null || (Number.isFinite(valor) && valor >= 0);

// Lê a lista de avaliações do arquivo JSON, ou retorna lista vazia se não existir.
function lerAvaliacoes() {
  try {
    return JSON.parse(fs.readFileSync(DB, 'utf8'));
  } catch {
    return [];
  }
}

// Grava a lista de avaliações no arquivo JSON de forma atômica, usando arquivo temporário.
function salvarAvaliacoes(lista) {
  fs.mkdirSync(path.dirname(DB), { recursive: true });
  const tmp = DB + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(lista, null, 2));
  fs.renameSync(tmp, DB);
}

// Envia uma resposta HTTP com status, tipo de conteúdo e corpo.
function responderHttp(res, status, tipo, corpo = '') {
  res.writeHead(status, { 'Content-Type': tipo });
  res.end(corpo);
}

// Envia uma resposta HTTP com o objeto serializado em JSON.
const responderJSON = (res, status, obj) => responderHttp(res, status, 'application/json; charset=utf-8', JSON.stringify(obj));

// Lê o corpo da requisição e o converte em objeto, recusando corpos maiores que o limite.
async function lerCorpoDaRequisicao(req) {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > MAX_BODY) throw new Error('Corpo muito grande');
  }
  return JSON.parse(data || '{}');
}

// Monta um novo registro de avaliação com id, datas e campos limpos.
function montarAvaliacao(b, nota, valor) {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    nome: textoLimpo(b.nome),
    marca: textoLimpo(b.marca),
    uva: textoLimpo(b.uva),
    local: textoLimpo(b.local),
    valor,
    quando: textoLimpo(b.quando).slice(0, 10) || dataDeHoje(),
    nota,
    texto: textoLimpo(b.texto),
    criadoEm: new Date().toISOString(),
  };
}

// Responde à rota GET com todas as avaliações salvas.
async function listarAvaliacoes(req, res) {
  responderJSON(res, 200, lerAvaliacoes());
}

// Valida a requisição POST e, se estiver correta, salva a nova avaliação no topo da lista.
async function criarAvaliacao(req, res) {
  const b = await lerCorpoDaRequisicao(req);
  const nota = Number(b.nota);
  const valor = valorAusente(b.valor) ? null : Number(b.valor);
  const valido = nomeEhValido(b) && notaEhValida(nota) && valorEhValido(valor);
  if (!valido) {
    return responderJSON(res, 400, { erro: 'Nome, nota (0 a 10) e valor (zero ou maior) inválidos.' });
  }

  const item = montarAvaliacao(b, nota, valor);
  salvarAvaliacoes([item, ...lerAvaliacoes()]);
  responderJSON(res, 201, item);
}

// Cria o handler que remove a avaliação com o id informado, ou responde 404 se não existir.
function excluirAvaliacao(id) {
  // Handler da rota DELETE /api/avaliacoes/:id.
  return async (req, res) => {
    const lista = lerAvaliacoes();
    const nova = lista.filter((x) => x.id !== id);
    if (nova.length === lista.length) {
      return responderJSON(res, 404, { erro: 'Não encontrado' });
    }
    salvarAvaliacoes(nova);
    responderJSON(res, 200, { ok: true });
  };
}

const ROTAS = {
  'GET /api/avaliacoes': listarAvaliacoes,
  'POST /api/avaliacoes': criarAvaliacao,
};

// Escolhe o handler da API para o método e caminho da requisição, ou undefined se não houver.
function escolherRota(req, pathname) {
  const id = pathname.match(ID_ROUTE)?.[1];
  if (id && req.method === 'DELETE') return excluirAvaliacao(id);
  return ROTAS[`${req.method} ${pathname}`];
}

// Serve um arquivo da pasta public, bloqueando caminhos fora dela e respondendo 404 se não existir.
function servirArquivoEstatico(pathname, res) {
  const arquivo = path.normalize(path.join(PUBLIC, pathname === '/' ? '/index.html' : pathname));
  if (!arquivo.startsWith(PUBLIC)) return responderHttp(res, 403, 'text/plain; charset=utf-8', 'Proibido');

  fs.readFile(arquivo, (err, buf) => {
    if (err) return responderHttp(res, 404, 'text/plain; charset=utf-8', 'Não encontrado');
    responderHttp(res, 200, TYPES[path.extname(arquivo)] || 'application/octet-stream', buf);
  });
}

// Cria o servidor HTTP: roteia a requisição para a API ou para arquivos estáticos.
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const rota = escolherRota(req, url.pathname);
  if (!rota) return servirArquivoEstatico(url.pathname, res);

  rota(req, res).catch(() => responderJSON(res, 400, { erro: 'Requisição inválida' }));
});

server.listen(PORT, () => console.log(`Rodando na porta ${PORT}`));
