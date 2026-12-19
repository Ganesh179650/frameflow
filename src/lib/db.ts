import mongoose from "mongoose";
import { env } from "@/lib/env";

const globalForMongoose = globalThis as unknown as {
  mongoose?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
};

async function connectDB(): Promise<typeof mongoose> {
  if (globalForMongoose.mongoose?.conn) return globalForMongoose.mongoose.conn;
  if (!globalForMongoose.mongoose) {
    globalForMongoose.mongoose = { conn: null, promise: null };
  }
  if (!globalForMongoose.mongoose.promise) {
    globalForMongoose.mongoose.promise = mongoose
      .connect(env.MONGODB_URI, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10_000,
      })
      .then((m) => m);
  }
  globalForMongoose.mongoose.conn = await globalForMongoose.mongoose.promise;
  return globalForMongoose.mongoose.conn;
}

export default connectDB;
