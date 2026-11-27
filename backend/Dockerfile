FROM node:20-alpine

WORKDIR /app

# Copy package files first (layer caching)
COPY package*.json ./

# Install dependencies (production only for smaller image)
RUN npm install --omit=dev

# Copy the rest of the source code
COPY . .

EXPOSE 5000

CMD ["node", "app.js"]
