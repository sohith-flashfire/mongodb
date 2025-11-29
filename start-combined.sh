#!/bin/bash

# Get MongoDB credentials
MONGO_USER=${MONGO_INITDB_ROOT_USERNAME:-admin}
MONGO_PASS=${MONGO_INITDB_ROOT_PASSWORD:-changeme123}
MONGO_DB=${MONGO_INITDB_DATABASE:-flashfire}

# URL Encode password to handle special characters like @
if command -v python3 &>/dev/null; then
    MONGO_PASS_ENCODED=$(python3 -c "import urllib.parse; print(urllib.parse.quote('''$MONGO_PASS'''))")
else
    # Fallback if python3 is not available (though it should be)
    echo "⚠️ Python3 not found, using raw password. Special characters might fail."
    MONGO_PASS_ENCODED=$MONGO_PASS
fi

# Start MongoDB in background with auth enabled
echo "🚀 Starting MongoDB..."
mongod --bind_ip_all --auth &
MONGOD_PID=$!

# Wait for MongoDB to start
echo "Waiting for MongoDB to be ready..."
until mongosh --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; do
  echo "Waiting for MongoDB socket..."
  sleep 2
done

echo "✅ MongoDB is up"

# Try to authenticate with provided credentials first
echo "Checking if user '${MONGO_USER}' exists..."
if mongosh -u "${MONGO_USER}" -p "${MONGO_PASS}" --authenticationDatabase admin --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; then
    echo "✅ User '${MONGO_USER}' already exists and authentication works."
else
    echo "⚠️  Authentication failed or user missing. Attempting to create user via localhost exception..."
    
    # Try to create user without auth (relying on localhost exception for first user)
    # We use a script that handles the creation idempotently
    mongosh admin --eval "
      try {
        db.createUser({
          user: '${MONGO_USER}',
          pwd: '${MONGO_PASS}',
          roles: [{ role: 'root', db: 'admin' }]
        });
        print('✅ User ${MONGO_USER} created successfully');
      } catch(e) {
        if (e.code === 51003) { // User already exists
            print('⚠️  User already exists, attempting to update password...');
            db.updateUser('${MONGO_USER}', { pwd: '${MONGO_PASS}' });
            print('✅ Password updated for ${MONGO_USER}');
        } else {
            print('❌ Error creating user: ' + e.message);
            quit(1);
        }
      }
    "
    
    # Verify it worked
    if [ $? -eq 0 ]; then
        echo "✅ User setup complete."
    else
        echo "❌ Failed to setup user. If auth is enabled and user exists, we might be locked out without correct credentials."
        # We don't exit here, we try one last auth check
    fi
fi

# Final Authentication Test
echo "Testing final authentication..."
MAX_RETRIES=30
COUNT=0
until mongosh -u "${MONGO_USER}" -p "${MONGO_PASS}" --authenticationDatabase admin --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; do
  echo "Waiting for authentication to work... ($COUNT/$MAX_RETRIES)"
  sleep 2
  COUNT=$((COUNT+1))
  if [ $COUNT -ge $MAX_RETRIES ]; then
    echo "❌ Authentication failed after $MAX_RETRIES attempts."
    exit 1
  fi
done

echo "✅ Authentication verified! Database is ready."

# Check if SOURCE_MONGODB_URI is set (only sync if provided)
if [ -n "$SOURCE_MONGODB_URI" ]; then
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "🚀 Starting sync from Atlas to Local MongoDB..."
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  
  # Build TARGET_MONGODB_URI with ENCODED password
  export TARGET_MONGODB_URI="mongodb://${MONGO_USER}:${MONGO_PASS_ENCODED}@localhost:27017/${MONGO_DB}?authSource=admin"
  
  # Run sync once (not periodic)
  cd /app
  node index.js --once
  
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "✅ Sync completed"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
else
  echo "⏩ SOURCE_MONGODB_URI not set - skipping sync"
  echo "💡 MongoDB is running without sync"
fi

# Keep MongoDB running
echo "✅ MongoDB service is running..."
wait $MONGOD_PID
