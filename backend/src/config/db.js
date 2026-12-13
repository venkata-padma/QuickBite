import mongoose from "mongoose";

const cached = globalThis._quickbiteMongoose || { conn: null, promise: null };
globalThis._quickbiteMongoose = cached;

/**
 * Connects to MongoDB using MONGODB_URI with connection caching for serverless environments.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri) {
    console.warn(
      "[DB] MONGODB_URI is not set in backend/.env. Skipping MongoDB connection until configured."
    );
    return null;
  }

  try {
    if (!cached.promise) {
      cached.promise = mongoose.connect(mongoUri).then((m) => {
        console.log(`[DB] MongoDB connected: ${m.connection.host}`);
        return m;
      });
    }
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    if (process.env.VERCEL) {
      throw error;
    }
    process.exit(1);
  }
};

/**
 * Maps Mongoose connection readyState to a readable status string.
 */
export const getDatabaseStatus = () => {
  if (!process.env.MONGODB_URI?.trim()) {
    return "not_configured";
  }

  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  return states[mongoose.connection.readyState] || "unknown";
};

export default connectDB;
