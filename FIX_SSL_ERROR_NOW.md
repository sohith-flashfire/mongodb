# 🚨 URGENT FIX: SSL Error on Render

## The Problem

Your backend is trying to connect with **SSL**, but MongoDB on Render **doesn't have SSL enabled**.

**Error**: `SSLHandshakeFailed: SSL handshake received but server is started without SSL support`

## ✅ Quick Fix (2 Minutes)

### Step 1: Go to Render Dashboard

1. Open your **Backend service** on Render
2. Click **"Environment"** tab

### Step 2: Find MONGODB_URI

Look for the `MONGODB_URI` environment variable.

### Step 3: Fix the Connection String

**❌ WRONG** (causes SSL error):
```
mongodb+srv://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin
```

**✅ CORRECT** (no SSL):
```
mongodb://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin
```

### Step 4: What to Change

1. **Change** `mongodb+srv://` → `mongodb://`
2. **Remove** any `?ssl=true` or `?tls=true` parameters
3. **Keep** everything else the same

### Step 5: Save

1. Click **"Save Changes"**
2. Backend will restart automatically
3. Check logs - should see: `✅ Database connected successfully!`

---

## 📋 Correct Format

```
mongodb://admin:<YOUR_PASSWORD>@flashfire-mongodb:27017/flashfire?authSource=admin
```

**Replace**:
- `<YOUR_PASSWORD>` with actual password from MongoDB service

**Example**:
```
mongodb://admin:abc123xyz456@flashfire-mongodb:27017/flashfire?authSource=admin
```

---

## 🔍 Why This Happens

- **`mongodb+srv://`** = Requires SSL (for MongoDB Atlas)
- **`mongodb://`** = No SSL needed (for internal networks)

**Render's internal network is already secure** - SSL not needed!

---

## ✅ After Fix

1. Backend restarts automatically
2. SSL errors stop appearing
3. Connection works normally
4. Check logs: `✅ Database connected successfully!`

---

**Do this now and the error will be fixed!** 🎉

