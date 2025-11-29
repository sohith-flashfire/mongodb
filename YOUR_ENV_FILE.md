# Your .env File Configuration

## For MongoDB Service (Deploy First)

**Service Name**: `flashfire-mongodb`  
**Type**: Web Service (Docker)

### Environment Variables:

```env
MONGO_INITDB_ROOT_USERNAME=flashfire
MONGO_INITDB_ROOT_PASSWORD=flashfire@1
MONGO_INITDB_DATABASE=flashfire
```

---

## For Sync Service (Deploy Second)

**Service Name**: `flashfire-mongodb-sync`  
**Type**: Background Worker (Node.js)

### Environment Variables:

```env
# Your Atlas MongoDB (source - where data comes from)
SOURCE_MONGODB_URI=mongodb+srv://sohith:1234@cluster0.cn7o08i.mongodb.net/20251125_164157_Copy-of-Your-DB

# Local MongoDB on Render (target - where data goes)
TARGET_MONGODB_URI=mongodb://flashfire:flashfire@1@flashfire-mongodb:27017/flashfire?authSource=admin

# Sync settings
BATCH_SIZE=300
PROGRESS_INTERVAL=5000
SYNC_INTERVAL=3600000
```

**Important Notes**:
- Use `mongodb+srv://` for Atlas (not `mongodb://`)
- Replace `flashfire-mongodb` with your actual MongoDB service name if different
- Password in TARGET_MONGODB_URI must match `MONGO_INITDB_ROOT_PASSWORD`

---

## For Backend Service (After Sync Completes)

**Service Name**: Your existing backend service

### Environment Variables:

```env
# Local MongoDB on Render (fast, no network latency)
MONGODB_URI=mongodb://flashfire:flashfire@1@flashfire-mongodb:27017/flashfire?authSource=admin

# Your other backend env vars...
PORT=8086
NODE_ENV=production
# ... etc
```

---

## Complete Example - Sync Service .env

Copy this exactly for your sync service:

```env
SOURCE_MONGODB_URI=mongodb+srv://sohith:1234@cluster0.cn7o08i.mongodb.net/20251125_164157_Copy-of-Your-DB
TARGET_MONGODB_URI=mongodb://flashfire:flashfire@1@flashfire-mongodb:27017/flashfire?authSource=admin
BATCH_SIZE=300
PROGRESS_INTERVAL=5000
SYNC_INTERVAL=3600000
```

---

## Quick Checklist

### MongoDB Service:
- [ ] `MONGO_INITDB_ROOT_USERNAME=flashfire`
- [ ] `MONGO_INITDB_ROOT_PASSWORD=flashfire@1`
- [ ] `MONGO_INITDB_DATABASE=flashfire`

### Sync Service:
- [ ] `SOURCE_MONGODB_URI=mongodb+srv://...` (your Atlas)
- [ ] `TARGET_MONGODB_URI=mongodb://flashfire:flashfire@1@flashfire-mongodb:27017/flashfire?authSource=admin`
- [ ] `BATCH_SIZE=300`
- [ ] `PROGRESS_INTERVAL=5000`
- [ ] `SYNC_INTERVAL=3600000`

### Backend Service (after sync):
- [ ] `MONGODB_URI=mongodb://flashfire:flashfire@1@flashfire-mongodb:27017/flashfire?authSource=admin`

---

**That's it!** Set these in Render's Environment tab for each service.

