# 🍷 vinhoteca

Aplicação simples para cadastrar os vinhos que você costuma comprar e os que experimenta, com nota e impressões de cada degustação.

- Nome, marca / vinícola, tipo de uva, local de compra, valor pago, data, nota (0 a 10) e texto avaliativo
- Busca em tempo real por nome, marca ou tipo de uva
- Banco de dados em arquivo JSON, sem banco externo
- Sem dependências npm: só Node.js
- Interface responsiva, cards coloridos pela nota
- Pronta para Docker (e Easypanel)

## Rodar localmente

Requisito: [Node.js](https://nodejs.org) 18 ou superior.

```bash
git clone https://github.com/ohrafaelmartins/vinhoteca.git
cd vinhoteca
node server.js
```

Acesse http://localhost:3000

Para outra porta: `PORT=8080 node server.js`

## Rodar com Docker

```bash
docker build -t vinhoteca .
docker run -p 3000:3000 -v "$(pwd)/data:/app/data" vinhoteca
```

O volume `/app/data` mantém as avaliações depois que o container é recriado.

## Deploy no Easypanel

1. Crie um serviço do tipo **App** apontando para o repositório (ou envie os arquivos).
2. Porta: `3000`.
3. Em **Mounts**, adicione um volume com caminho `/app/data`. Sem isso, os dados são perdidos a cada novo deploy.

## Variáveis de ambiente

| Variável  | Padrão                          | Descrição                    |
|-----------|---------------------------------|------------------------------|
| `PORT`    | `3000`                          | Porta do servidor HTTP       |
| `DB_FILE` | `data/avaliacoes.json`          | Caminho do arquivo JSON      |

## API

| Método | Rota                  | Descrição                                         |
|--------|-----------------------|---------------------------------------------------|
| GET    | `/api/avaliacoes`     | Lista todas as avaliações                         |
| POST   | `/api/avaliacoes`     | Cria uma avaliação (`nome` e `nota` obrigatórios) |
| DELETE | `/api/avaliacoes/:id` | Remove uma avaliação                              |

Exemplo:

```bash
curl -X POST http://localhost:3000/api/avaliacoes \
  -H 'Content-Type: application/json' \
  -d '{"nome":"Malbec Reserva","marca":"Exemplo","uva":"Malbec","local":"Mercado","valor":89.9,"quando":"2026-11-29","nota":8.5,"texto":"Frutado e encorpado"}'
```

## Estrutura

```
server.js          servidor HTTP e API (sem frameworks)
public/            interface (HTML, CSS e JS)
data/              arquivo JSON com as avaliações (ignorado pelo git)
Dockerfile         imagem para Docker / Easypanel
```

## Contribuindo

Contribuições são bem-vindas. Abra uma issue para sugerir mudanças ou envie um pull request.

## Licença

[MIT](LICENSE)
