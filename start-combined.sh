#!/bin/bash

# Start MongoDB in background
mongod --bind_ip_all &

# Wait for MongoDB to start
echo "Waiting for MongoDB to start..."
sleep 10

# Check if MongoDB is ready
until mongosh --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; do
  echo "Waiting for MongoDB..."
  sleep 2
done

echo "✅ MongoDB is ready"

# Check if SOURCE_MONGODB_URI is set (only sync if provided)
if [ -n "$SOURCE_MONGODB_URI" ]; then
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "🚀 Starting sync from Atlas to Local MongoDB..."
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  
  # Build TARGET_MONGODB_URI from environment variables
  MONGO_USER=${MONGO_INITDB_ROOT_USERNAME:-admin}
  MONGO_PASS=${MONGO_INITDB_ROOT_PASSWORD:-changeme123}
  MONGO_DB=${MONGO_INITDB_DATABASE:-flashfire}
  
  export TARGET_MONGODB_URI="mongodb://${MONGO_USER}:${MONGO_PASS}@localhost:27017/${MONGO_DB}?authSource=admin"
  
  # Run sync once (not periodic)
  cd /app
  node index.js --once
  
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "✅ Sync completed (or skipped if no SOURCE_MONGODB_URI)"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
else
  echo "⏩ SOURCE_MONGODB_URI not set - skipping sync"
  echo "💡 MongoDB is running without sync"
fi

# Keep MongoDB running
echo "✅ MongoDB service is running..."
wait

