FROM node:22-alpine



WORKDIR /geo/backend



COPY package*.json ./



RUN npm ci


COPY . .


EXPOSE 3000


CMD ["npm", "run", "dev"]