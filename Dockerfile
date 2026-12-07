FROM node:24-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --omit=dev

# Copy application code
COPY . .


# Application port
EXPOSE 3000

# Start Express server
CMD ["npm", "start"]