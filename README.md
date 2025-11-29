# MongoDB Docker Setup for FlashFire Dashboard

This directory contains a Docker-based MongoDB solution that can run locally or on Render, with automatic sync from your remote MongoDB instance.

## 🚀 Quick Start

### 1. Setup Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Edit `.env` and set:
- `SOURCE_MONGODB_URI`: Your current remote MongoDB URI (MongoDB Atlas)
- `MONGO_ROOT_PASSWORD`: Change the default password
- `SYNC_INTERVAL`: How often to sync (default: 1 hour)

### 2. Start MongoDB

```bash
# Start MongoDB and sync service
docker-compose up -d

# View logs
docker-compose logs -f mongodb
docker-compose logs -f mongodb-sync
```

### 3. Update Backend Connection

Update your backend `.env` file:

```env
# For local development
MONGODB_URI=mongodb://admin:changeme123@localhost:27017/flashfire?authSource=admin

# For Render deployment (use Render's internal network)
MONGODB_URI=mongodb://admin:changeme123@mongodb:27017/flashfire?authSource=admin
```

## 📋 Features

- ✅ **Local MongoDB Instance**: Fast, local database without network latency
- ✅ **Automatic Sync**: Copies data from remote MongoDB to local instance
- ✅ **Data Persistence**: MongoDB data persists in Docker volumes
- ✅ **Health Checks**: Automatic health monitoring and restart
- ✅ **Performance Optimized**: Tuned for better performance

## 🔧 Configuration

### MongoDB Connection String Format

```
mongodb://[username]:[password]@[host]:[port]/[database]?authSource=admin
```

### Sync Service

The sync service runs automatically and:
- Syncs all collections from source to target
- Copies indexes for better performance
- Handles large datasets in batches
- Logs all operations to `sync-service/logs/`

### Manual Sync

To run a one-time sync:

```bash
docker-compose run --rm mongodb-sync npm run sync-once
```

## 🐳 Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Remove everything (including data)
docker-compose down -v
```

## 📊 Performance Improvements

### Expected Improvements:
- **Latency**: Reduced from 100-500ms to <10ms (local network)
- **Throughput**: 5-10x faster queries
- **Reliability**: No network timeouts or connection issues

### Backend Code Optimizations Needed:

1. **Connection Pooling**: Already configured in `ConnectDB.js`
2. **Indexes**: Already created in schema models
3. **Bulk Operations**: Consider using `bulkWrite` for multiple updates
4. **Query Optimization**: Use `.lean()` for read-only queries (already done)

## 🚢 Deployment on Render

### Option 1: Deploy MongoDB as Separate Service

1. Create a new **Web Service** on Render
2. Use this repository's `mongodb` directory
3. Set environment variables in Render dashboard
4. Update backend to use Render's internal MongoDB URL

### Option 2: Deploy with Backend (docker-compose)

1. Update backend's `docker-compose.yml` to include MongoDB service
2. Deploy entire stack together
3. Use Render's internal networking for connections

### Render Environment Variables

Set these in Render dashboard:

```
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=<strong-password>
SOURCE_MONGODB_URI=<your-remote-mongodb-uri>
SYNC_INTERVAL=3600000
```

## 🔍 Troubleshooting

### MongoDB not starting

```bash
# Check logs
docker-compose logs mongodb

# Check if port 27017 is available
netstat -an | grep 27017
```

### Sync service not working

```bash
# Check sync logs
docker-compose logs mongodb-sync

# Verify source MongoDB URI is accessible
docker-compose run --rm mongodb-sync node -e "console.log(process.env.SOURCE_MONGODB_URI)"
```

### Connection refused

- Verify MongoDB is running: `docker-compose ps`
- Check connection string format
- Ensure `authSource=admin` is included

## 📝 Notes

- **Data Safety**: The sync service uses `upsert`, so it won't delete existing data
- **Initial Sync**: First sync may take time depending on database size
- **Network**: Use Render's internal network for best performance
- **Backup**: Consider setting up regular backups of the local MongoDB

## 🔐 Security

- Change default passwords in production
- Use strong passwords for `MONGO_ROOT_PASSWORD`
- Restrict MongoDB port exposure (use Render's internal network)
- Enable MongoDB authentication (already enabled)

## 📚 Additional Resources

- [MongoDB Docker Hub](https://hub.docker.com/_/mongo)
- [MongoDB Performance Best Practices](https://docs.mongodb.com/manual/administration/production-notes/)
- [Render Docker Deployment](https://render.com/docs/docker)

