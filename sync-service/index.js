import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const SOURCE_URI = process.env.SOURCE_MONGODB_URI;
const TARGET_URI = process.env.TARGET_MONGODB_URI || 'mongodb://admin:changeme123@mongodb:27017/flashfire?authSource=admin';
const SYNC_INTERVAL = parseInt(process.env.SYNC_INTERVAL || '3600000', 10); // Default: 1 hour
// Optimized batch size for large datasets (100k+ records)
const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || '300', 10);
const SYNC_ONCE = process.argv.includes('--once');
const PROGRESS_INTERVAL = parseInt(process.env.PROGRESS_INTERVAL || '5000', 10); // Log progress every 5000 docs

// Validate SOURCE_URI format
if (SOURCE_URI) {
  if (!SOURCE_URI.startsWith('mongodb://') && !SOURCE_URI.startsWith('mongodb+srv://')) {
    log('⚠️  WARNING: SOURCE_MONGODB_URI should start with mongodb:// or mongodb+srv://', 'WARN');
  }
  if (SOURCE_URI.includes('cluster') && !SOURCE_URI.startsWith('mongodb+srv://')) {
    log('⚠️  WARNING: Atlas clusters typically require mongodb+srv:// format', 'WARN');
    log('💡 Consider using: mongodb+srv://sohith:1234@cluster0.cn7o08i.mongodb.net/20251125_164157_Copy-of-Your-DB', 'INFO');
  }
}

// Logging setup
const logDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const logFile = path.join(logDir, `sync-${new Date().toISOString().split('T')[0]}.log`);

function log(message, level = 'INFO') {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level}] ${message}`;
  console.log(logMessage);
  fs.appendFileSync(logFile, logMessage + '\n');
}

// MongoDB connections
let sourceConnection = null;
let targetConnection = null;

async function connectDatabases() {
  const maxRetries = 5;
  let retryCount = 0;

  while (retryCount < maxRetries) {
    try {
      log(`Connecting to source MongoDB (Atlas)... (Attempt ${retryCount + 1}/${maxRetries})`);
      
      // Connection options optimized for Atlas
      const sourceOptions = {
        serverSelectionTimeoutMS: 60000,
        socketTimeoutMS: 90000,
        connectTimeoutMS: 60000,
        maxPoolSize: 10,
        minPoolSize: 2,
        retryWrites: true,
        retryReads: true,
      };
      
      // If using mongodb+srv:// (Atlas), add SSL options
      if (SOURCE_URI && SOURCE_URI.includes('mongodb+srv://')) {
        sourceOptions.tls = true;
        sourceOptions.tlsAllowInvalidCertificates = false;
      }
      
      sourceConnection = await mongoose.createConnection(SOURCE_URI, sourceOptions).asPromise();
      log('✅ Connected to source MongoDB (Atlas)');

      log(`Connecting to target MongoDB (Local)... (Attempt ${retryCount + 1}/${maxRetries})`);
      targetConnection = await mongoose.createConnection(TARGET_URI, {
        serverSelectionTimeoutMS: 30000,
        socketTimeoutMS: 45000,
        connectTimeoutMS: 30000,
        maxPoolSize: 20,
        minPoolSize: 5,
      }).asPromise();
      log('✅ Connected to target MongoDB (Local)');

      return true;
    } catch (error) {
      retryCount++;
      log(`❌ Database connection failed (Attempt ${retryCount}/${maxRetries}): ${error.message}`, 'ERROR');
      
      if (error.message.includes('authentication') || error.message.includes('auth')) {
        log('💡 Authentication error - check username/password in SOURCE_MONGODB_URI', 'ERROR');
      }
      
      if (error.message.includes('ENOTFOUND') || error.message.includes('DNS')) {
        log('💡 DNS resolution error - check cluster hostname in SOURCE_MONGODB_URI', 'ERROR');
      }
      
      if (retryCount >= maxRetries) {
        log('❌ Max retries reached. Connection failed.', 'ERROR');
        throw error;
      }
      
      // Wait before retry (exponential backoff)
      const waitTime = Math.min(2000 * Math.pow(2, retryCount - 1), 30000);
      log(`⏳ Retrying in ${waitTime / 1000}s...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
}

async function getCollections(sourceDb) {
  try {
    const collections = await sourceDb.listCollections().toArray();
    return collections.map(c => c.name).filter(name => !name.startsWith('system.'));
  } catch (error) {
    log(`Error listing collections: ${error.message}`, 'ERROR');
    throw error;
  }
}

async function syncCollection(collectionName, sourceDb, targetDb) {
  try {
    log(`Syncing collection: ${collectionName}`);
    
    const sourceCollection = sourceDb.collection(collectionName);
    const targetCollection = targetDb.collection(collectionName);

    // Get total count
    const totalCount = await sourceCollection.countDocuments();
    log(`  Total documents: ${totalCount}`);

    if (totalCount === 0) {
      log(`  ⏩ Skipping empty collection`);
      return { synced: 0, skipped: 0, errors: 0 };
    }

    // Create indexes on target (copy from source)
    try {
      const indexes = await sourceCollection.indexes();
      for (const index of indexes) {
        if (index.name !== '_id_') {
          try {
            await targetCollection.createIndex(index.key, {
              name: index.name,
              unique: index.unique,
              sparse: index.sparse,
              background: true,
            });
            log(`  ✅ Created index: ${index.name}`);
          } catch (err) {
            if (!err.message.includes('already exists')) {
              log(`  ⚠️  Index creation warning: ${err.message}`, 'WARN');
            }
          }
        }
      }
    } catch (err) {
      log(`  ⚠️  Could not copy indexes: ${err.message}`, 'WARN');
    }

    let synced = 0;
    let skipped = 0;
    let errors = 0;
    let processed = 0;
    const startTime = Date.now();
    let lastProgressLog = Date.now();
    
    // Use larger batch size for cursor to reduce round trips
    const cursor = sourceCollection.find({}).batchSize(BATCH_SIZE * 2);

    // Process in batches
    while (await cursor.hasNext()) {
      const batch = [];
      let batchCount = 0;

      // Collect batch
      while (batchCount < BATCH_SIZE && await cursor.hasNext()) {
        try {
          const doc = await cursor.next();
          if (doc) {
            batch.push(doc);
            batchCount++;
          }
        } catch (err) {
          log(`  ⚠️  Error reading document: ${err.message}`, 'WARN');
          errors++;
        }
      }

      if (batch.length === 0) break;

      // Bulk write to target
      try {
        const operations = batch.map(doc => ({
          updateOne: {
            filter: { _id: doc._id },
            update: { $set: doc },
            upsert: true,
          },
        }));

        const result = await targetCollection.bulkWrite(operations, { 
          ordered: false,
          writeConcern: { w: 1 } // Acknowledge after primary write (faster)
        });
        
        synced += result.upsertedCount + result.modifiedCount;
        skipped += result.matchedCount - result.modifiedCount;
        processed += batch.length;
      } catch (err) {
        log(`  ⚠️  Batch error: ${err.message}`, 'WARN');
        errors += batch.length;
        processed += batch.length;
      }

      // Progress reporting - more frequent for large datasets
      const now = Date.now();
      const timeSinceLastLog = now - lastProgressLog;
      const shouldLog = processed % PROGRESS_INTERVAL === 0 || timeSinceLastLog >= 10000; // Every 5k docs or 10 seconds
      
      if (shouldLog) {
        const elapsed = (now - startTime) / 1000;
        const rate = processed / elapsed;
        const remaining = totalCount - processed;
        const eta = remaining / rate;
        const percent = ((processed / totalCount) * 100).toFixed(1);
        
        log(`  📊 Progress: ${processed.toLocaleString()}/${totalCount.toLocaleString()} (${percent}%) | Rate: ${rate.toFixed(0)} docs/s | ETA: ${eta.toFixed(0)}s`);
        lastProgressLog = now;
      }
    }

    log(`  ✅ Collection sync complete: ${synced} synced, ${skipped} skipped, ${errors} errors`);
    return { synced, skipped, errors };
  } catch (error) {
    log(`  ❌ Error syncing collection ${collectionName}: ${error.message}`, 'ERROR');
    throw error;
  }
}

async function syncAll() {
  try {
    log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    log('Starting MongoDB sync from Atlas to Local...');
    log(`Source (Atlas): ${SOURCE_URI?.replace(/\/\/.*@/, '//***:***@')}`);
    log(`Target (Local): ${TARGET_URI?.replace(/\/\/.*@/, '//***:***@')}`);
    log(`Batch Size: ${BATCH_SIZE}`);
    log(`Progress Interval: ${PROGRESS_INTERVAL} documents`);
    log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    await connectDatabases();

    const sourceDb = sourceConnection.db;
    const targetDb = targetConnection.db;

    const collections = await getCollections(sourceDb);
    log(`Found ${collections.length} collections to sync`);

    const summary = {
      collections: collections.length,
      totalSynced: 0,
      totalSkipped: 0,
      totalErrors: 0,
      startTime: new Date(),
    };

    for (const collectionName of collections) {
      try {
        const result = await syncCollection(collectionName, sourceDb, targetDb);
        summary.totalSynced += result.synced;
        summary.totalSkipped += result.skipped;
        summary.totalErrors += result.errors;
      } catch (error) {
        log(`Failed to sync collection ${collectionName}: ${error.message}`, 'ERROR');
        summary.totalErrors++;
      }
    }

    const duration = (new Date() - summary.startTime) / 1000;
    log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    log('Sync Summary:');
    log(`  Collections: ${summary.collections}`);
    log(`  Documents synced: ${summary.totalSynced}`);
    log(`  Documents skipped: ${summary.totalSkipped}`);
    log(`  Errors: ${summary.totalErrors}`);
    log(`  Duration: ${duration.toFixed(2)}s`);
    log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    return summary;
  } catch (error) {
    log(`Sync failed: ${error.message}`, 'ERROR');
    throw error;
  }
}

// Main execution
async function main() {
  try {
    // If SOURCE_URI is not set, exit gracefully (sync will be skipped)
    if (!SOURCE_URI) {
      log('⏩ SOURCE_MONGODB_URI not set - sync will be skipped');
      log('💡 MongoDB will run without syncing from Atlas');
      process.exit(0);
    }
    
    // Validate and warn about connection string format
    if (SOURCE_URI.includes('cluster') && !SOURCE_URI.startsWith('mongodb+srv://')) {
      log('⚠️  WARNING: Atlas clusters typically require mongodb+srv:// format', 'WARN');
      log('💡 Your current URI uses mongodb:// - if connection fails, try mongodb+srv://', 'INFO');
    }
    
    log(`Using SOURCE_MONGODB_URI: ${SOURCE_URI.replace(/\/\/.*@/, '//***:***@')}`);
    log(`Using TARGET_MONGODB_URI: ${TARGET_URI.replace(/\/\/.*@/, '//***:***@')}`);

    if (SYNC_ONCE) {
      log('Running one-time sync...');
      await syncAll();
      process.exit(0);
    } else {
      log(`Starting periodic sync service (interval: ${SYNC_INTERVAL / 1000}s)`);
      
      // Initial sync
      await syncAll();

      // Periodic sync
      setInterval(async () => {
        try {
          await syncAll();
        } catch (error) {
          log(`Periodic sync failed: ${error.message}`, 'ERROR');
        }
      }, SYNC_INTERVAL);

      // Keep process alive
      process.on('SIGTERM', async () => {
        log('Received SIGTERM, shutting down gracefully...');
        if (sourceConnection) await sourceConnection.close();
        if (targetConnection) await targetConnection.close();
        process.exit(0);
      });
    }
  } catch (error) {
    log(`Fatal error: ${error.message}`, 'ERROR');
    process.exit(1);
  }
}

main();

