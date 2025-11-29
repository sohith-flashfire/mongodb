# Deploying MongoDB on Render & Connecting Your Backend

## 🎯 Overview

When you deploy MongoDB on Render, you'll get an **internal connection string** that your backend can use. Render services on the same account can communicate via internal networking.

## 🚀 Option 1: Deploy MongoDB as Separate Service (Recommended)

### Step 1: Prepare for Render Deployment

Create a `render.yaml` file in the `mongodb/` directory:

```yaml
services:
  - type: web
    name: flashfire-mongodb
    env: docker
    dockerfilePath: ./Dockerfile
    dockerContext: .
    envVars:
      - key: MONGO_INITDB_ROOT_USERNAME
        value: admin
      - key: MONGO_INITDB_ROOT_PASSWORD
        generateValue: true  # Render generates secure password
      - key: MONGO_INITDB_DATABASE
        value: flashfire
    healthCheckPath: /
    numInstances: 1
```

### Step 2: Deploy MongoDB Service

1. **Go to Render Dashboard**: https://dashboard.render.com
2. **Click "New +"** → **"Web Service"**
3. **Connect your repository** (or create new)
4. **Settings**:
   - **Name**: `flashfire-mongodb`
   - **Root Directory**: `mongodb`
   - **Environment**: `Docker`
   - **Dockerfile Path**: `Dockerfile`
   - **Docker Context**: `.`

5. **Environment Variables**:
   ```
   MONGO_INITDB_ROOT_USERNAME=admin
   MONGO_INITDB_ROOT_PASSWORD=<generate-secure-password>
   MONGO_INITDB_DATABASE=flashfire
   ```

6. **Advanced Settings**:
   - **Health Check**: Disable (or use custom)
   - **Auto-Deploy**: Yes

7. **Click "Create Web Service"**

### Step 3: Get MongoDB Connection String

After deployment, Render will give you:

**Internal Connection String** (for services on same account):
```
mongodb://admin:<PASSWORD>@flashfire-mongodb:<PORT>/flashfire?authSource=admin
```

**But Render uses service names**, so it's actually:
```
mongodb://admin:<PASSWORD>@flashfire-mongodb:27017/flashfire?authSource=admin
```

### Step 4: Update Backend Environment Variables

In your **backend service** on Render:

1. Go to **Environment** tab
2. Add/Update:
   ```
   MONGODB_URI=mongodb://admin:<PASSWORD>@flashfire-mongodb:27017/flashfire?authSource=admin
   ```
   Replace `<PASSWORD>` with the password from MongoDB service

3. **Save Changes** → Backend will restart automatically

---

## 🚀 Option 2: Deploy MongoDB + Sync Service Together

### Step 1: Update docker-compose.yml for Render

Render doesn't support `docker-compose` directly, but you can deploy services separately or use a single Dockerfile.

### Option 2A: Single Container with Both Services

Create `Dockerfile.combined`:

```dockerfile
FROM node:18-alpine

# Install MongoDB
RUN apk add --no-cache mongodb-tools

# Install sync service dependencies
WORKDIR /app
COPY sync-service/package.json sync-service/package-lock.json* ./sync-service/
RUN cd sync-service && npm install --production

# Copy sync service
COPY sync-service/ ./sync-service/

# Start script
COPY start.sh .
RUN chmod +x start.sh

CMD ["./start.sh"]
```

Create `start.sh`:

```bash
#!/bin/sh

# Start MongoDB sync service
cd /app/sync-service
node index.js &

# Keep container running
wait
```

**But this is complex** - Option 1 is better!

---

## 🔗 Option 3: Use Render's Internal Service Discovery (Best)

### How Render Services Connect

Render services can connect using **service names**:

```
mongodb://admin:password@flashfire-mongodb:27017/flashfire?authSource=admin
```

Where `flashfire-mongodb` is your MongoDB service name.

### Step-by-Step Connection Setup

#### 1. Deploy MongoDB Service

- **Service Name**: `flashfire-mongodb`
- **Type**: Web Service (Docker)
- **Port**: 27017 (exposed internally)

#### 2. Get MongoDB Password

After MongoDB deploys:
- Go to MongoDB service → **Environment** tab
- Copy `MONGO_INITDB_ROOT_PASSWORD` value
- Or use Render's generated password

#### 3. Update Backend Service

In your **backend service** environment variables:

```env
MONGODB_URI=mongodb://admin:YOUR_PASSWORD_HERE@flashfire-mongodb:27017/flashfire?authSource=admin
```

**Important**: 
- Use service name `flashfire-mongodb` (not `localhost`)
- Port `27017` (MongoDB default)
- `authSource=admin` (required for authentication)

#### 4. Deploy Sync Service (Optional)

If you want automatic syncing:

1. **Create new Web Service**: `flashfire-mongodb-sync`
2. **Root Directory**: `mongodb/sync-service`
3. **Environment Variables**:
   ```
   SOURCE_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/flashfire
   TARGET_MONGODB_URI=mongodb://admin:PASSWORD@flashfire-mongodb:27017/flashfire?authSource=admin
   SYNC_INTERVAL=3600000
   BATCH_SIZE=500
   ```

---

## 📋 Complete Render Setup Guide

### MongoDB Service Configuration

**Service Type**: Web Service  
**Name**: `flashfire-mongodb`  
**Environment**: Docker  
**Dockerfile**: `mongodb/Dockerfile`  
**Docker Context**: `mongodb/`  

**Environment Variables**:
```env
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=<generate-secure-password>
MONGO_INITDB_DATABASE=flashfire
```

**Port**: 27017 (internal only)

### Backend Service Configuration

**Update Environment Variables**:
```env
MONGODB_URI=mongodb://admin:<MONGODB_PASSWORD>@flashfire-mongodb:27017/flashfire?authSource=admin
NODE_ENV=production
PORT=8086
# ... other vars
```

**Important**: 
- Replace `<MONGODB_PASSWORD>` with actual password
- Use service name `flashfire-mongodb` (Render's internal DNS)
- Both services must be on same Render account

### Sync Service Configuration (Optional)

**Service Type**: Background Worker  
**Name**: `flashfire-mongodb-sync`  
**Root Directory**: `mongodb/sync-service`  
**Build Command**: `npm install`  
**Start Command**: `node index.js`  

**Environment Variables**:
```env
SOURCE_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/flashfire?retryWrites=true&w=majority
TARGET_MONGODB_URI=mongodb://admin:<MONGODB_PASSWORD>@flashfire-mongodb:27017/flashfire?authSource=admin
SYNC_INTERVAL=3600000
BATCH_SIZE=500
PROGRESS_INTERVAL=5000
```

---

## 🔍 Verification Steps

### 1. Check MongoDB is Running

In Render dashboard:
- MongoDB service shows "Live" status
- Check logs for: `✅ Database connected successfully`

### 2. Test Backend Connection

Check backend logs:
```bash
# Should see:
✅ Database connected successfully!
📊 MongoDB Connection Status: connected
```

### 3. Test API Endpoint

```bash
curl https://your-backend.onrender.com/health
# Should return: {"status": "OK", ...}
```

### 4. Verify Database Operations

Test a database operation:
```bash
curl https://your-backend.onrender.com/getalljobs
# Should return jobs data (if any)
```

---

## 🔐 Security Best Practices

1. **Use Strong Passwords**: Let Render generate passwords
2. **Internal Network Only**: MongoDB port not exposed publicly
3. **Environment Variables**: Never commit passwords
4. **Service Names**: Use descriptive names
5. **Regular Backups**: Set up MongoDB backups

---

## 🐛 Troubleshooting

### Connection Refused

**Problem**: Backend can't connect to MongoDB

**Solutions**:
- ✅ Verify service name matches exactly: `flashfire-mongodb`
- ✅ Check MongoDB password is correct
- ✅ Ensure both services on same Render account
- ✅ Verify `authSource=admin` in connection string
- ✅ Check MongoDB service is "Live"

### Authentication Failed

**Problem**: `Authentication failed` error

**Solutions**:
- ✅ Verify username: `admin`
- ✅ Check password matches MongoDB service env var
- ✅ Ensure `authSource=admin` in connection string
- ✅ Verify database name: `flashfire`

### Service Not Found

**Problem**: `getaddrinfo ENOTFOUND flashfire-mongodb`

**Solutions**:
- ✅ Verify MongoDB service name is correct
- ✅ Ensure both services on same Render account
- ✅ Check MongoDB service is deployed and running
- ✅ Wait a few minutes after deployment (DNS propagation)

### Connection Timeout

**Problem**: Connection times out

**Solutions**:
- ✅ Check MongoDB service health
- ✅ Verify port is `27017`
- ✅ Check MongoDB logs for errors
- ✅ Ensure MongoDB container started successfully

---

## 📊 Connection String Format Reference

### For Render Internal Network:

```
mongodb://[username]:[password]@[service-name]:[port]/[database]?authSource=admin
```

**Example**:
```
mongodb://admin:MySecurePassword123@flashfire-mongodb:27017/flashfire?authSource=admin
```

### Components:

- `admin` - MongoDB root username
- `MySecurePassword123` - Password from env var
- `flashfire-mongodb` - **Service name** (not URL!)
- `27017` - MongoDB port
- `flashfire` - Database name
- `authSource=admin` - Authentication database

---

## 🎯 Quick Checklist

Before deploying:

- [ ] MongoDB Dockerfile ready
- [ ] Environment variables configured
- [ ] Service name decided: `flashfire-mongodb`
- [ ] Backend ready to update connection string

After deploying MongoDB:

- [ ] MongoDB service shows "Live"
- [ ] Copied MongoDB password
- [ ] Updated backend `MONGODB_URI`
- [ ] Backend restarted automatically
- [ ] Verified connection in logs

---

## 💡 Pro Tips

1. **Use Render's Password Generator**: More secure than manual passwords
2. **Service Names Matter**: Use consistent naming (`flashfire-mongodb`, `flashfire-backend`)
3. **Internal Network**: Services communicate via internal network (faster, secure)
4. **Health Checks**: Monitor MongoDB service health
5. **Logs**: Check logs if connection fails

---

## 📝 Example: Complete Setup

### 1. MongoDB Service

**Render Dashboard** → **New Web Service**
- Name: `flashfire-mongodb`
- Repo: Your repo
- Root Directory: `mongodb`
- Dockerfile: `Dockerfile`
- Env Vars:
  ```
  MONGO_INITDB_ROOT_USERNAME=admin
  MONGO_INITDB_ROOT_PASSWORD=<auto-generated>
  MONGO_INITDB_DATABASE=flashfire
  ```

### 2. Backend Service

**Update Environment**:
```
MONGODB_URI=mongodb://admin:<copy-password-from-mongodb-service>@flashfire-mongodb:27017/flashfire?authSource=admin
```

### 3. Verify

Check backend logs:
```
✅ Database connected successfully!
```

**Done!** Your backend is now connected to MongoDB on Render! 🎉

---

**Key Point**: Use the **service name** (`flashfire-mongodb`) instead of `localhost` or an IP address. Render handles internal DNS resolution automatically!

