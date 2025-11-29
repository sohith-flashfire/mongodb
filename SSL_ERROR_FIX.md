# 🔧 Fix: SSL Handshake Error on Render

## ❌ Error You're Seeing

```
SSLHandshakeFailed: SSL handshake received but server is started without SSL support
```

## 🔍 What's Wrong

Your **backend is trying to connect with SSL**, but your **MongoDB on Render doesn't have SSL enabled**.

**Common Causes**:
1. Using `mongodb+srv://` connection string (requires SSL)
2. Connection string has `?ssl=true` parameter
3. MongoDB Docker container doesn't have SSL certificates

## ✅ Solution: Use Non-SSL Connection String

For **Render's internal network**, SSL is **not needed** (it's already secure). Use a plain `mongodb://` connection string.

### Step 1: Check Your Backend Connection String

In your **Backend service** on Render, check `MONGODB_URI`:

**❌ Wrong (causes SSL error)**:
```
mongodb+srv://admin:pass@flashfire-mongodb:27017/flashfire?authSource=admin
mongodb://admin:pass@flashfire-mongodb:27017/flashfire?ssl=true&authSource=admin
mongodb://admin:pass@flashfire-mongodb:27017/flashfire?tls=true&authSource=admin
```

**✅ Correct (no SSL)**:
```
mongodb://admin:pass@flashfire-mongodb:27017/flashfire?authSource=admin
```

### Step 2: Update Connection String

1. Go to **Backend service** → **Environment** tab
2. Find `MONGODB_URI`
3. **Remove**:
   - `mongodb+srv://` → Change to `mongodb://`
   - `?ssl=true` → Remove
   - `?tls=true` → Remove
   - Any SSL-related parameters

4. **Keep**:
   - `mongodb://` (not `mongodb+srv://`)
   - `authSource=admin` (required)
   - Service name: `flashfire-mongodb`
   - Port: `27017`

### Step 3: Correct Format

```
mongodb://admin:<PASSWORD>@flashfire-mongodb:27017/flashfire?authSource=admin
```

**Example**:
```
mongodb://admin:abc123xyz456@flashfire-mongodb:27017/flashfire?authSource=admin
```

### Step 4: Save & Restart

1. Click **"Save Changes"**
2. Backend will restart automatically
3. Check logs - should see: `✅ Database connected successfully!`

---

## 🔍 Verify Connection String Format

### ✅ Correct Connection Strings:

```
# Basic (recommended)
mongodb://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin

# With retryWrites (optional)
mongodb://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin&retryWrites=true

# With read preference (optional)
mongodb://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin&readPreference=primary
```

### ❌ Wrong Connection Strings:

```
# Uses SSL (mongodb+srv requires SSL)
mongodb+srv://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin

# Has SSL parameter
mongodb://admin:password@flashfire-mongodb:27017/flashfire?ssl=true&authSource=admin

# Has TLS parameter
mongodb://admin:password@flashfire-mongodb:27017/flashfire?tls=true&authSource=admin
```

---

## 🎯 Quick Fix Checklist

- [ ] Connection string uses `mongodb://` (not `mongodb+srv://`)
- [ ] No `?ssl=true` or `?tls=true` parameters
- [ ] Service name is correct: `flashfire-mongodb`
- [ ] Password matches MongoDB service env var
- [ ] Includes `?authSource=admin`
- [ ] Port is `27017`

---

## 📝 Why This Happens

### `mongodb+srv://` vs `mongodb://`

- **`mongodb+srv://`**: 
  - Used for MongoDB Atlas (cloud)
  - **Requires SSL/TLS**
  - Uses DNS SRV records
  - Not needed for local/internal MongoDB

- **`mongodb://`**:
  - Standard MongoDB connection
  - **No SSL required** (for internal networks)
  - Direct IP/hostname connection
  - Perfect for Render internal network

### Render Internal Network

- Services communicate via **private network**
- Already **secure** (not exposed publicly)
- **SSL not needed** for internal connections
- Faster without SSL overhead

---

## 🐛 Still Having Issues?

### Check Backend Logs

Look for connection errors:
```bash
# In Render dashboard → Backend service → Logs
```

Should see:
```
✅ Database connected successfully!
```

Not:
```
❌ SSLHandshakeFailed
❌ SSL handshake received but server is started without SSL support
```

### Verify MongoDB is Running

1. Check MongoDB service status: Should be "Live"
2. Check MongoDB logs: Should show no errors
3. Verify environment variables are set correctly

### Test Connection Manually

If you have MongoDB shell access:
```bash
mongosh "mongodb://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin"
```

---

## ✅ After Fix

Once you update the connection string:

1. **Backend restarts** automatically
2. **Check logs** - should see successful connection
3. **Test API** - should work normally
4. **No more SSL errors** in MongoDB logs

---

## 💡 Pro Tip

**For Render internal services**: Always use `mongodb://` (not `mongodb+srv://`)

**For MongoDB Atlas**: Use `mongodb+srv://` (requires SSL)

**For local development**: Use `mongodb://` (no SSL needed)

---

**Fix**: Change your `MONGODB_URI` from `mongodb+srv://` to `mongodb://` and remove any SSL parameters! 🎉

