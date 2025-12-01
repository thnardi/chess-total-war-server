FROM node:20-alpine

WORKDIR /app

# Copia arquivos de dependências
COPY package*.json ./
COPY tsconfig.json ./

# Instala dependências
RUN npm ci

# Copia código fonte
COPY src ./src
COPY shared ./shared

# Compila TypeScript
RUN npm run build

# Expõe porta
EXPOSE 3000

# Comando para iniciar o servidor
CMD ["npm", "run", "start:prod"]

