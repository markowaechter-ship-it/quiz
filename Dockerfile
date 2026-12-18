FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8787
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --chown=node:node server.js spielmix.js gameshow.js pakt.js keller.js mitlaeufer.js zweite-chance.js stechen.js verlauf.js spass.js offline.js speicher.js bluff.js minispiel.js ereignisse.js schaetzfragen.json ladder.js avatars.js avatars-food.json avatars-animals.json avatars-objects.json quiz.html fragen.json fragenpool.json ./
COPY --chown=node:node arcade ./arcade
COPY --chown=node:node fragenpakete ./fragenpakete
USER node
EXPOSE 8787
CMD ["node","server.js"]
