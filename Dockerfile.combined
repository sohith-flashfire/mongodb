FROM mongo:7.0

# Install Node.js 20 for sync service (minimal install)
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl ca-certificates gnupg && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y --no-install-recommends nodejs && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/*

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

# Start both MongoDB and sync service
CMD ["/start-combined.sh"]

