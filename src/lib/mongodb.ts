import { MongoClient, type Db } from "mongodb";

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

const DEFAULT_DB_NAME = "taif_bookstore";
const DEFAULT_COLLECTION_NAME = "books";

function getMongoUri(): string {
  const uri = process.env.TAIF_ANAS_MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      "TAIF_ANAS_MONGODB_URI is not set. Add TAIF_ANAS_MONGODB_URI to your .env.local or environment variables.",
    );
  }
  return uri;
}

async function getClient(): Promise<MongoClient> {
  if (!globalThis._mongoClientPromise) {
    const client = new MongoClient(getMongoUri());
    globalThis._mongoClientPromise = client.connect().catch((error) => {
      globalThis._mongoClientPromise = undefined;
      throw error;
    });
  }
  return globalThis._mongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getClient();
  const dbName = process.env.MONGODB_DB?.trim();
  return dbName ? client.db(dbName) : client.db(DEFAULT_DB_NAME);
}

export function getBooksCollectionName(): string {
  return process.env.MONGODB_COLLECTION?.trim() || DEFAULT_COLLECTION_NAME;
}
