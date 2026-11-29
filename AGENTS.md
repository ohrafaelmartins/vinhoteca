# AGENTS.md

Guia para agentes de IA e colaboradores que trabalham neste repositório.

## Sobre o projeto

**Vinhoteca** é uma aplicação open source para cadastrar vinhos comprados ou
experimentados, com nota (0 a 10) e impressões de degustação.

- Backend: Node.js puro (`http`, `fs`, `path`), sem frameworks
- Frontend: HTML, CSS e JS puros em `public/`
- Banco: arquivo JSON em `data/avaliacoes.json` (criado automaticamente)
- Sem dependências npm. Não adicione nenhuma sem discutir antes.

## Estrutura

```
server.js        servidor HTTP e API REST
public/
  index.html     página com CSS embutido
  app.js         lógica do front (fetch, renderização)
data/            JSON local (ignorado pelo git, exceto .gitkeep)
Dockerfile       imagem para Docker e Easypanel (porta 3000, volume /app/data)
README.md        documentação pública
LICENSE          MIT
```

## Como rodar

```bash
node server.js                 # http://localhost:3000
PORT=8080 node server.js       # outra porta
DB_FILE=/tmp/teste.json node server.js   # banco temporário para testes
```

Verificação rápida antes de qualquer commit:

```bash
node --check server.js && node --check public/app.js
```

## Regras de código (clean code)

- **Sem `if` aninhado.** Use retornos antecipados (`if (!x) return ...`) ou funções menores.
- **Sem código repetido.** Antes de escrever, procure helpers existentes
  (`responderHttp`, `responderJSON`, `lerAvaliacoes`, `salvarAvaliacoes`, `chamarApi`, `criarElemento`, `dataDeHoje`, `textoLimpo`).
  Se um trecho aparecer duas vezes, extraia uma função.
- **Toda função tem um comentário de uma linha, em português, descrevendo o que ela faz**, acima da declaração. Ao criar ou alterar uma função, mantenha o comentário atualizado.
- Funções pequenas, com nomes em português, no mesmo estilo do código existente.
- Mantenha a densidade de comentários e a formatação atuais.
- Não adicione dependências, frameworks, bundlers ou etapas de build.

## Tamanho

O projeto deve ficar **abaixo de 2 MB** (hoje está em dezenas de KB).
Não adicione imagens, fontes ou bibliotecas pesadas. Ao incluir algo, verifique com `du -sh .` (o `.git` conta, então compare com o tamanho esperado).

## Privacidade (repositório público)

- **Nunca** commite `data/*.json`, zips ou qualquer avaliação real.
- **Nunca** coloque nome pessoal, e-mail, caminho do computador (`/Users/...`),
  tokens ou dados de compra reais em código, README, testes ou commits.
- Use o e-mail noreply do GitHub nos commits:
  `ohrafaelmartins@users.noreply.github.com`.
- Dados de exemplo devem ser fictícios (ex.: "Malbec Reserva", "Mercado Exemplo").

## Git e publicação

- Branch principal: `main`. Repositório: `ohrafaelmartins/vinhoteca` (público).
- Mensagens de commit curtas, no imperativo ou descritivas, em português:
  `Adiciona campo de local de compra`, `Corrige validação de valor`.
- Antes de commitar, confira `git status` e `git diff --cached` para garantir
  que nenhum dado pessoal ou arquivo de `data/` entrou no commit.
- Não faça `push --force` na `main`.

## Testes manuais

Não há suíte automatizada. Para validar mudanças na API, suba o servidor com
`DB_FILE` apontando para um arquivo temporário e teste com `curl`:

- `GET /api/avaliacoes` retorna lista
- `POST /api/avaliacoes` com nome e nota válidos retorna 201
- `POST` com nota acima de 10 ou valor negativo retorna 400
- `DELETE /api/avaliacoes/<id-inexistente>` retorna 404
- `GET /` e `GET /app.js` retornam 200

Pare o servidor ao terminar os testes.

## Dados do modelo

Cada avaliação tem: `id`, `nome`, `marca`, `uva`, `local`, `valor` (número ou `null`),
`quando` (AAAA-MM-DD), `nota` (0 a 10), `texto`, `criadoEm` (ISO).

Para mudar esses campos, atualize em conjunto: `montarAvaliacao` e validações
em `server.js`, o formulário em `public/index.html`, a renderização em
`public/app.js` e a seção de API no `README.md`.

## Deploy

- Docker: `docker build -t vinhoteca .`
- Easypanel: porta `3000`, volume montado em `/app/data`. Sem o volume, os dados
  são perdidos a cada deploy.
