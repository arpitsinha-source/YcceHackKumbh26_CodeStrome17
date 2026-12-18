FROM node:22-alpine
WORKDIR /app

COPY package.json ./
COPY shared/package.json ./shared/
COPY frontend/package.json ./frontend/

RUN npm install --workspace=shared --workspace=frontend

COPY shared ./shared
COPY frontend ./frontend

RUN npm --workspace=shared run build
RUN npm --workspace=frontend run build

EXPOSE 3000
CMD ["npm", "--workspace=frontend", "run", "start"]
