FROM node:20-alpine

WORKDIR /app

COPY package.json server.js ./
COPY public ./public
COPY data ./data

ENV PORT=3000
ENV DB_FILE=/app/data/avaliacoes.json

EXPOSE 3000

CMD ["node", "server.js"]
