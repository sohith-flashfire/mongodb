# Single Service Setup - MongoDB + Sync Combined

## ✅ One Service Does Everything!

Deploy **ONE service** that:
1. ✅ Runs MongoDB
2. ✅ Syncs from Atlas **only if** `SOURCE_MONGODB_URI` is set
3. ✅ Skips sync on redeploy if `SOURCE_MONGODB_URI` is not set

---

## 🚀 Deploy on Render

### Step 1: Create Web Service

1. **Render Dashboard** → **New +** → **Web Service**
2. **Settings**:
   - **Name**: `flashfire-mongodb`
   - **Root Directory**: `mongodb`
   - **Environment**: `Docker`
   - **Dockerfile Path**: `Dockerfile`
   - **Docker Context**: `.`

### Step 2: Environment Variables

#### First Time (With Sync):

```env
# MongoDB Configuration
MONGO_INITDB_ROOT_USERNAME=flashfire
MONGO_INITDB_ROOT_PASSWORD=flashfire@1
MONGO_INITDB_DATABASE=flashfire

# Sync Configuration (ONLY SET THIS FIRST TIME)
SOURCE_MONGODB_URI=mongodb+srv://sohith:1234@cluster0.cn7o08i.mongodb.net/20251125_164157_Copy-of-Your-DB

# Optional Sync Settings
BATCH_SIZE=300
PROGRESS_INTERVAL=5000
```

#### After First Deploy (Remove SOURCE_MONGODB_URI):

```env
# MongoDB Configuration
MONGO_INITDB_ROOT_USERNAME=flashfire
MONGO_INITDB_ROOT_PASSWORD=flashfire@1
MONGO_INITDB_DATABASE=flashfire

# Don't set SOURCE_MONGODB_URI - sync will be skipped
```

---

## 📋 How It Works

### First Deployment:
1. MongoDB starts
2. Script checks: `SOURCE_MONGODB_URI` is set? ✅
3. Runs sync: Copies all data from Atlas → Local MongoDB
4. Sync completes
5. MongoDB keeps running

### Redeploy (Without SOURCE_MONGODB_URI):
1. MongoDB starts
2. Script checks: `SOURCE_MONGODB_URI` is set? ❌
3. Skips sync: "SOURCE_MONGODB_URI not set - skipping sync"
4. MongoDB keeps running (with existing data)

---

## 🔗 Connect Your Backend

After first deploy completes, use this in your backend:

```env
MONGODB_URI=mongodb://flashfire:flashfire@1@flashfire-mongodb:27017/flashfire?authSource=admin
```

---

## ✅ Benefits

- ✅ **One service** instead of two
- ✅ **Sync only when needed** (set SOURCE_MONGODB_URI)
- ✅ **No sync on redeploy** (remove SOURCE_MONGODB_URI)
- ✅ **Simpler setup** - less to manage
- ✅ **Cost effective** - one service instead of two

---

## 🎯 Quick Checklist

### First Deploy:
- [ ] `MONGO_INITDB_ROOT_USERNAME=flashfire`
- [ ] `MONGO_INITDB_ROOT_PASSWORD=flashfire@1`
- [ ] `MONGO_INITDB_DATABASE=flashfire`
- [ ] `SOURCE_MONGODB_URI=mongodb+srv://...` (your Atlas)
- [ ] `BATCH_SIZE=300` (optional)
- [ ] `PROGRESS_INTERVAL=5000` (optional)

### After Sync Completes:
- [ ] Remove `SOURCE_MONGODB_URI` from environment variables
- [ ] Redeploy (sync will be skipped)
- [ ] Use local MongoDB in backend

---

**That's it!** One service, syncs once, then just runs MongoDB! 🎉

