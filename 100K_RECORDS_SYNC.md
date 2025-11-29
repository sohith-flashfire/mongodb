# ✅ 100K Records Sync - Setup Guide

## 🎯 Quick Answer

**YES, your connection string format is CORRECT!**

The format in `.env.example` line 8:
```env
SOURCE_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/flashfire?retryWrites=true&w=majority
```

This is the **correct format** for MongoDB Atlas. Just replace:
- `username` → Your Atlas username
- `password` → Your Atlas password  
- `cluster.mongodb.net` → Your actual cluster hostname

## 🚀 Optimized for 100K Records

The sync service has been **optimized** for your 100k records:

### ✅ Optimizations Made:

1. **Increased Batch Size**: 100 → **500 documents** per batch
   - Faster processing
   - Fewer network round trips
   - Better throughput

2. **Better Progress Reporting**: 
   - Shows progress every **5,000 documents** or **10 seconds**
   - Displays: `Progress: 25,000/100,000 (25%) | Rate: 500 docs/s | ETA: 150s`
   - Real-time ETA calculation

3. **Improved Connection Handling**:
   - Retry logic with exponential backoff
   - Higher connection pool for large transfers
   - Better timeout settings for Atlas connections

4. **Error Handling**:
   - Continues on individual document errors
   - Logs batch errors without stopping
   - Tracks errors separately

## ⏱️ Expected Sync Time

For **100,000 records**:

| Document Size | Estimated Time |
|--------------|----------------|
| Small (<1KB) | 5-10 minutes |
| Medium (1-10KB) | 10-20 minutes |
| Large (>10KB) | 20-40 minutes |

**Actual time depends on:**
- Network speed between Render and Atlas
- Document size
- Atlas cluster performance tier

## 📋 Setup Steps

### 1. Configure `.env` File

```bash
cd mongodb
cp .env.example .env
```

Edit `.env` and set your Atlas connection string:
```env
SOURCE_MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/flashfire?retryWrites=true&w=majority

# Optimized settings for 100k records
BATCH_SIZE=500
PROGRESS_INTERVAL=5000
SYNC_INTERVAL=3600000
```

### 2. Start MongoDB & Sync Service

```bash
docker-compose up -d
```

This starts:
- ✅ MongoDB container (local database)
- ✅ Sync service (copies from Atlas to local)

### 3. Monitor Sync Progress

```bash
# Watch sync logs in real-time
docker-compose logs -f mongodb-sync
```

You'll see output like:
```
[2024-01-15T10:00:00.000Z] [INFO] Starting MongoDB sync...
[2024-01-15T10:00:05.000Z] [INFO] ✅ Connected to source MongoDB
[2024-01-15T10:00:06.000Z] [INFO] ✅ Connected to target MongoDB
[2024-01-15T10:00:07.000Z] [INFO] Found 3 collections to sync
[2024-01-15T10:00:08.000Z] [INFO] Syncing collection: jobs
[2024-01-15T10:00:09.000Z] [INFO]   Total documents: 100000
[2024-01-15T10:00:15.000Z] [INFO]   📊 Progress: 5,000/100,000 (5%) | Rate: 500 docs/s | ETA: 190s
[2024-01-15T10:00:25.000Z] [INFO]   📊 Progress: 10,000/100,000 (10%) | Rate: 500 docs/s | ETA: 180s
...
[2024-01-15T10:20:00.000Z] [INFO]   ✅ Collection sync complete: 100000 synced, 0 skipped, 0 errors
```

### 4. Verify Sync Completion

```bash
# Check sync summary in logs
docker-compose logs mongodb-sync | grep "Sync Summary"

# Or connect to MongoDB and verify
docker-compose exec mongodb mongosh -u admin -p changeme123 --authenticationDatabase admin
# Then in MongoDB shell:
use flashfire
db.jobs.countDocuments()  # Should show ~100k
```

## 🔍 Troubleshooting

### Connection Issues

**Problem**: "Authentication failed"
- ✅ Check username/password in connection string
- ✅ Verify user exists in Atlas
- ✅ Ensure database name is correct (`flashfire`)

**Problem**: "Connection timeout"
- ✅ Check Atlas Network Access (IP whitelist)
- ✅ Add Render's IP range or `0.0.0.0/0` for testing
- ✅ Verify cluster is running in Atlas

### Slow Sync

**Problem**: Sync is very slow (>1 hour)
- ✅ Check Atlas cluster tier (free tier is slower)
- ✅ Verify network connection
- ✅ Check document sizes (large documents = slower sync)
- ✅ Consider increasing `BATCH_SIZE` to 1000 (if memory allows)

### Sync Stuck/Stopped

**Problem**: Sync stops mid-way
- ✅ Check logs: `docker-compose logs mongodb-sync`
- ✅ Restart sync: `docker-compose restart mongodb-sync`
- ✅ Check MongoDB container: `docker-compose ps mongodb`

## 📊 Performance Monitoring

### Check Sync Status

```bash
# View current sync progress
docker-compose logs mongodb-sync --tail 50

# Check MongoDB container health
docker-compose ps mongodb

# View resource usage
docker stats flashfire-mongodb
```

### Verify Data Integrity

```bash
# Compare record counts
# In Atlas (source):
# Use MongoDB Compass or Atlas UI to check collection counts

# In local MongoDB (target):
docker-compose exec mongodb mongosh -u admin -p changeme123 --authenticationDatabase admin
use flashfire
db.jobs.countDocuments()
db.users.countDocuments()
# Compare with Atlas counts
```

## 🎯 Success Indicators

You'll know sync is successful when:

- ✅ Logs show: `✅ Collection sync complete`
- ✅ Sync Summary shows: `Documents synced: 100000`
- ✅ Local MongoDB has same record counts as Atlas
- ✅ No errors in sync logs
- ✅ Backend can connect to local MongoDB

## 🔄 After Initial Sync

Once initial sync completes:

1. **Update Backend Connection**:
   ```env
   MONGODB_URI=mongodb://admin:changeme123@mongodb:27017/flashfire?authSource=admin
   ```

2. **Periodic Sync**: The sync service runs automatically every hour
   - Keeps local DB updated with changes from Atlas
   - Only syncs changed documents (upsert)

3. **Monitor**: Check sync logs periodically to ensure it's working

## 📝 Notes

- **First sync takes longest** (full copy)
- **Subsequent syncs are faster** (only changes)
- **Sync runs in background** - doesn't block your application
- **Data is safe** - uses upsert, won't delete existing data
- **Indexes are copied** - maintains performance

## ✅ Checklist

Before starting sync:

- [ ] Atlas connection string configured in `.env`
- [ ] Atlas network access allows Render IPs
- [ ] Docker and docker-compose installed
- [ ] `.env` file created and configured
- [ ] Ready to wait 10-20 minutes for initial sync

---

**Your connection string format is correct!** Just replace the credentials and you're ready to sync 100k records! 🚀

