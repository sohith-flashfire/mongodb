# MongoDB Connection String Guide

## ✅ Your Remote MongoDB Atlas Connection String Format

**YES, the format in `.env.example` (line 8) is CORRECT!**

```env
SOURCE_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/flashfire?retryWrites=true&w=majority
```

### Format Breakdown:

```
mongodb+srv://[username]:[password]@[cluster-host]/[database]?[options]
```

- `mongodb+srv://` - SRV connection format (for MongoDB Atlas)
- `username:password` - Your Atlas credentials
- `cluster.mongodb.net` - Your Atlas cluster hostname
- `flashfire` - Database name
- `retryWrites=true&w=majority` - Write concern options (recommended)

## 🔍 How to Get Your Atlas Connection String

1. **Login to MongoDB Atlas**: https://cloud.mongodb.com
2. **Go to your cluster** → Click "Connect"
3. **Choose "Connect your application"**
4. **Copy the connection string** - it will look like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. **Add your database name** after the hostname:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/flashfire?retryWrites=true&w=majority
   ```

## 📝 Example `.env` Configuration

```env
# Your remote MongoDB Atlas URI (replace with your actual credentials)
SOURCE_MONGODB_URI=mongodb+srv://myuser:mypassword123@cluster0.abc123.mongodb.net/flashfire?retryWrites=true&w=majority

# Local MongoDB (automatically configured in docker-compose)
# TARGET_MONGODB_URI=mongodb://admin:changeme123@mongodb:27017/flashfire?authSource=admin

# Sync settings optimized for 100k records
SYNC_INTERVAL=3600000
BATCH_SIZE=500
PROGRESS_INTERVAL=5000
```

## ✅ Verification Checklist

Before running sync, verify:

- [ ] **Connection String Format**: Starts with `mongodb+srv://`
- [ ] **Username/Password**: Correct Atlas credentials
- [ ] **Cluster Hostname**: Matches your Atlas cluster
- [ ] **Database Name**: `flashfire` (or your actual DB name)
- [ ] **Network Access**: Atlas allows connections from Render IPs (or 0.0.0.0/0 for testing)
- [ ] **Authentication**: Database user has read permissions

## 🧪 Test Connection

Test your connection string:

```bash
# Using MongoDB shell
mongosh "mongodb+srv://username:password@cluster.mongodb.net/flashfire"

# Or test from Node.js
node -e "
  const mongoose = require('mongoose');
  mongoose.connect('YOUR_CONNECTION_STRING')
    .then(() => console.log('✅ Connected!'))
    .catch(e => console.error('❌ Failed:', e.message));
"
```

## 🔐 Security Notes

1. **Never commit** `.env` file with real credentials
2. **Use environment variables** in Render dashboard
3. **Restrict IP access** in Atlas (use Render's IP ranges if possible)
4. **Use strong passwords** for database users
5. **Rotate credentials** periodically

## 🚨 Common Issues

### "Authentication failed"
- Check username/password are correct
- Verify user exists in Atlas
- Check database name matches

### "Connection timeout"
- Check network access in Atlas (IP whitelist)
- Verify cluster is running
- Check firewall rules

### "DNS resolution failed"
- Verify cluster hostname is correct
- Check internet connectivity
- Ensure `mongodb+srv://` format is used

## 📊 For 100k Records

The sync service is now optimized for large datasets:

- **Batch Size**: 500 documents per batch (increased from 100)
- **Progress Logging**: Every 5,000 documents or 10 seconds
- **Connection Pool**: Optimized for large transfers
- **Estimated Time**: ~10-20 minutes for 100k records (depends on document size)

## 🎯 Next Steps

1. ✅ Copy your Atlas connection string to `.env`
2. ✅ Set `SOURCE_MONGODB_URI` in `.env`
3. ✅ Start sync service: `docker-compose up -d mongodb-sync`
4. ✅ Monitor logs: `docker-compose logs -f mongodb-sync`
5. ✅ Wait for sync completion (check logs for "Sync Summary")

---

**Your connection string format is correct!** Just replace `username`, `password`, and `cluster.mongodb.net` with your actual Atlas credentials.

