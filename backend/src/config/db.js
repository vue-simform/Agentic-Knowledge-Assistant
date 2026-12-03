// Mongoose is the library we use to talk to MongoDB.
import mongoose from "mongoose";
import { env } from "./env.js";

// Opens the connection to MongoDB. Called once when the server starts.
export async function connectDB() {
  await mongoose.connect(env.mongodbUri, { dbName: env.dbName });
  console.log(`[db] Mongo connected (${env.dbName})`);
}
