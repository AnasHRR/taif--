
import { MongoClient, type Db, type MongoClientOptions } from "mongodb";
import { attachDatabasePool } from "@vercel/functions";

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

const DEFAULT_DB_NAME = "taif_bookstore";
const DEFAULT_COLLECTION_NAME = "books";

// Get MongoDB connection string from environment variables
function getMongoUri(): string {
  const uri = process.env.TAIF_ANAS_MONGODB_URI?.trim();

  if (!uri) {
    throw new Error(
      "TAIF_ANAS_MONGODB_URI is not set. Please configure it in Vercel Environment Variables or .env.local."
    );
  }

  return uri;
}

// MongoDB client configuration for Vercel
const options: MongoClientOptions = {
  appName: "taif-bookstore-vercel",
  maxIdleTimeMS: 5000,
};

// Create a reusable MongoDB client
const client = new MongoClient(getMongoUri(), options);

// Attach database pool management for Vercel
attachDatabasePool(client);

// Reuse connection during development and production
async function getClient(): Promise<MongoClient> {
  if (!globalThis._mongoClientPromise) {
    globalThis._mongoClientPromise = client.connect().catch((error) => {
      globalThis._mongoClientPromise = undefined;
      throw error;
    });
  }

  return globalThis._mongoClientPromise;
}

// Get the MongoDB database
export async function getMongoDb(): Promise<Db> {
  const mongoClient = await getClient();

  const dbName =
    process.env.MONGODB_DB?.trim() || DEFAULT_DB_NAME;

  return mongoClient.db(dbName);
}

// Get books collection name
export function getBooksCollectionName(): string {
  return (
    process.env.MONGODB_COLLECTION?.trim() ||
    DEFAULT_COLLECTION_NAME
  );
}

// Get books collection
export async function getBooksCollection() {
  const db = await getMongoDb();

  return db.collection(getBooksCollectionName());
}

export default client;
