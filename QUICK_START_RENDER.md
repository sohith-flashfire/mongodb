# 🚀 Quick Start: Deploy MongoDB on Render & Connect Backend

## Step-by-Step Guide

### Step 1: Deploy MongoDB Service

1. **Go to Render Dashboard**: https://dashboard.render.com
2. **Click "New +"** → **"Web Service"**
3. **Connect Repository**: Link your GitHub repo
4. **Configure Service**:
   - **Name**: `flashfire-mongodb`
   - **Root Directory**: `mongodb`
   - **Environment**: `Docker`
   - **Dockerfile Path**: `Dockerfile`
   - **Docker Context**: `.`

5. **Environment Variables**:
   ```
   MONGO_INITDB_ROOT_USERNAME=admin
   MONGO_INITDB_ROOT_PASSWORD=<click "Generate" for secure password>
   MONGO_INITDB_DATABASE=flashfire
   ```

6. **Click "Create Web Service"**
7. **Wait for deployment** (2-3 minutes)

### Step 2: Get MongoDB Connection String

After MongoDB deploys:

1. **Go to MongoDB service** → **Environment** tab
2. **Copy the password** from `MONGO_INITDB_ROOT_PASSWORD`
3. **Note the service name**: `flashfire-mongodb`

**Connection String Format**:
```
mongodb://admin:<PASSWORD>@flashfire-mongodb:27017/flashfire?authSource=admin
```

**Example** (replace `<PASSWORD>` with actual password):
```
mongodb://admin:abc123xyz456@flashfire-mongodb:27017/flashfire?authSource=admin
```

### Step 3: Update Backend Service

1. **Go to your Backend service** on Render
2. **Click "Environment"** tab
3. **Add/Update** `MONGODB_URI`:
   ```
   MONGODB_URI=mongodb://admin:abc123xyz456@flashfire-mongodb:27017/flashfire?authSource=admin
   ```
   (Replace `abc123xyz456` with actual password from Step 2)

4. **Click "Save Changes"**
5. **Backend will restart automatically**

### Step 4: Verify Connection

1. **Check Backend Logs**:
   - Go to Backend service → **Logs** tab
   - Look for: `✅ Database connected successfully!`

2. **Test API**:
   ```bash
   curl https://your-backend.onrender.com/health
   ```

**Done!** 🎉 Your backend is now connected to MongoDB on Render!

---

## 🔑 Key Points

- ✅ **Service Name**: Use `flashfire-mongodb` (not `localhost`)
- ✅ **Port**: Always `27017`
- ✅ **Password**: Get from MongoDB service environment variables
- ✅ **Auth Source**: Must include `?authSource=admin`

---

## 📋 Connection String Template

Copy this and fill in your password:

```
mongodb://admin:<YOUR_PASSWORD_HERE>@flashfire-mongodb:27017/flashfire?authSource=admin
```

---

## 🆘 Troubleshooting

**Connection Failed?**
- Check MongoDB service is "Live"
- Verify password is correct
- Ensure service name matches: `flashfire-mongodb`
- Check `authSource=admin` is included

**Need Help?**
- See `RENDER_DEPLOYMENT.md` for detailed guide
- See `RENDER_CONNECTION_EXAMPLES.md` for examples

