# MongoDB Docker Deployment Guide

## 🚀 Quick Start (5 Minutes)

### Step 1: Setup Environment

```bash
cd mongodb
cp .env.example .env
```

Edit `.env` and set your remote MongoDB URI:
```env
SOURCE_MONGODB_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/flashfire
MONGO_ROOT_PASSWORD=your-strong-password-here
```

### Step 2: Start MongoDB

```bash
docker-compose up -d
```

### Step 3: Wait for Initial Sync

Check sync logs:
```bash
docker-compose logs -f mongodb-sync
```

Wait for message: `✅ Collection sync complete`

### Step 4: Update Backend

Update your backend `.env`:
```env
# For local development
MONGODB_URI=mongodb://admin:your-strong-password-here@localhost:27017/flashfire?authSource=admin

# For Render deployment (use service name)
MONGODB_URI=mongodb://admin:your-strong-password-here@mongodb:27017/flashfire?authSource=admin
```

### Step 5: Restart Backend

```bash
# Your backend should now connect to local MongoDB
# Test it:
curl http://localhost:8086/health
```

## 🐳 Docker Commands

```bash
# Start services
docker-compose up -d

# View all logs
docker-compose logs -f

# View MongoDB logs only
docker-compose logs -f mongodb

# View sync service logs only
docker-compose logs -f mongodb-sync

# Stop services
docker-compose down

# Stop and remove all data
docker-compose down -v

# Restart services
docker-compose restart

# Check service status
docker-compose ps
```

## 🔍 Verification

### Check MongoDB is Running

```bash
# Connect to MongoDB shell
docker-compose exec mongodb mongosh -u admin -p changeme123 --authenticationDatabase admin

# In MongoDB shell:
show dbs
use flashfire
show collections
db.jobs.countDocuments()
```

### Check Sync Service

```bash
# View sync logs
docker-compose logs mongodb-sync | tail -50

# Run manual sync
docker-compose run --rm mongodb-sync npm run sync-once
```

## 🚢 Deploy on Render

### Option 1: Deploy MongoDB as Separate Service

1. **Create New Web Service** on Render
2. **Repository**: Point to your repo's `mongodb` directory
3. **Build Command**: `docker-compose up -d`
4. **Start Command**: `docker-compose up -d`
5. **Environment Variables**:
   ```
   SOURCE_MONGODB_URI=mongodb+srv://...
   MONGO_ROOT_PASSWORD=strong-password
   SYNC_INTERVAL=3600000
   ```

### Option 2: Add to Backend docker-compose.yml

Add MongoDB service to your backend's `docker-compose.yml`:

```yaml
services:
  backend:
    # ... your backend config ...
    depends_on:
      - mongodb
  
  mongodb:
    image: mongo:7.0
    environment:
      - MONGO_INITDB_ROOT_USERNAME=admin
      - MONGO_INITDB_ROOT_PASSWORD=${MONGO_ROOT_PASSWORD}
    volumes:
      - mongodb_data:/data/db
    restart: unless-stopped

volumes:
  mongodb_data:
```

### Update Backend Connection

In Render, set environment variable:
```
MONGODB_URI=mongodb://admin:your-password@mongodb:27017/flashfire?authSource=admin
```

## 🔧 Troubleshooting

### MongoDB Won't Start

```bash
# Check if port 27017 is in use
netstat -an | grep 27017

# Check Docker logs
docker-compose logs mongodb

# Check MongoDB container
docker-compose ps mongodb
```

### Sync Service Not Working

```bash
# Check sync logs
docker-compose logs mongodb-sync

# Verify source MongoDB URI
docker-compose run --rm mongodb-sync env | grep SOURCE_MONGODB_URI

# Test connection manually
docker-compose run --rm mongodb-sync node -e "
  const mongoose = require('mongoose');
  mongoose.connect(process.env.SOURCE_MONGODB_URI)
    .then(() => console.log('Connected'))
    .catch(e => console.error('Failed:', e.message));
"
```

### Connection Refused Errors

1. **Check MongoDB is running**: `docker-compose ps`
2. **Verify connection string format**:
   ```
   mongodb://username:password@host:port/database?authSource=admin
   ```
3. **Check authentication**: Ensure `authSource=admin` is included
4. **For Render**: Use service name `mongodb` instead of `localhost`

### Slow Initial Sync

- **Normal**: First sync can take 10-30 minutes for large databases
- **Monitor progress**: `docker-compose logs -f mongodb-sync`
- **Check collection counts**: Connect to MongoDB and run `db.collection.countDocuments()`

## 📊 Performance Testing

### Before (Remote MongoDB)

```bash
# Test query time
time curl http://localhost:8086/getalljobs
# Expected: 2-5 seconds
```

### After (Local MongoDB)

```bash
# Test query time
time curl http://localhost:8086/getalljobs
# Expected: <500ms
```

## 🔐 Security Checklist

- [ ] Changed default `MONGO_ROOT_PASSWORD`
- [ ] MongoDB port not exposed publicly (use Render internal network)
- [ ] Strong password for MongoDB root user
- [ ] Source MongoDB URI stored securely (not in code)
- [ ] Regular backups configured (optional but recommended)

## 📝 Next Steps

1. ✅ Deploy MongoDB Docker
2. ✅ Update backend connection
3. ✅ Verify performance improvement
4. ⚠️ Consider optimizing `saveToDashboard` with bulk operations (see PERFORMANCE_ANALYSIS.md)
5. ⚠️ Add performance monitoring

## 🆘 Need Help?

- Check `README.md` for detailed documentation
- Review `PERFORMANCE_ANALYSIS.md` for optimization tips
- See `POSTGRESQL_MIGRATION.md` if considering database migration

