FROM node:22


WORKDIR /geo/backend


COPY . .


RUN npm ci


EXPOSE 3000

    
CMD [ "node","server.js" ]