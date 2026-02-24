FROM node:20-alpine

# Install Python for multi-language support
RUN apk add --no-cache python3

WORKDIR /app

# Copy package files and install dependencies
COPY package.json ./
RUN npm install --production

# Copy app source
COPY . .

# Create temp execution directory
RUN mkdir -p /tmp/algo_exec

EXPOSE 3000

CMD ["node", "server.js"]
