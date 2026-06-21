FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --production
COPY src/server ./src/server
COPY db ./db
EXPOSE 443
CMD ["node", "src/server/index.js"]
