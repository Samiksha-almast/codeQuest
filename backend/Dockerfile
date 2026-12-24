FROM node:20-alpine

WORKDIR /app

# 1. Copy backend package files and install dependencies
COPY backend/package*.json ./backend/
WORKDIR /app/backend
RUN npm ci --omit=dev

# 2. Copy shared, frontend data, and backend source code
WORKDIR /app
COPY shared ./shared
COPY frontend/src/data ./frontend/src/data
COPY backend ./backend

# 3. Run from the backend folder
WORKDIR /app/backend
EXPOSE 4000
CMD ["npm", "start"]