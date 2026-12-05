import mongoose from 'mongoose';

const cached = globalThis._mongooseCache || (globalThis._mongooseCache = { promise: null });

export default async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.');
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri).catch((e) => {
      cached.promise = null;
      throw e;
    });
  }
  await cached.promise;
  return mongoose;
}
