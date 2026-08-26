import mongoose from 'mongoose';

/**
 * Connect to MongoDB. Throws if the connection fails so the caller can
 * decide whether to exit the process.
 */
export async function connectDB(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[db] Connected to MongoDB');

  mongoose.connection.on('error', (err) => {
    console.error('[db] Connection error:', err);
  });
}
