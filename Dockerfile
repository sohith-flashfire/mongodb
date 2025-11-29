FROM mongo:7.0

# Install Node.js 20 for sync service
RUN apt-get update && \
    apt-get install -y curl && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y nodejs && \
    rm -rf /var/lib/apt/lists/*

# Create app directory for sync service
WORKDIR /app

# Copy sync service files
COPY sync-service/package.json sync-service/package-lock.json* ./
RUN npm install --production

# Copy sync service code
COPY sync-service/ ./

# Copy startup script
COPY start-combined.sh /start-combined.sh
RUN chmod +x /start-combined.sh

# Expose MongoDB port
EXPOSE 27017

# Start both MongoDB and sync service (sync only if SOURCE_MONGODB_URI is set)
CMD ["/start-combined.sh"]

