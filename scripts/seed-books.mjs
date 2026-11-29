import dotenv from "dotenv";
import { MongoClient } from "mongodb";
import { books } from "../src/data/books.ts";

dotenv.config({ path: ".env.local" });
dotenv.config();

const uri = process.env.MONGODB_URI?.trim();
if (!uri) {
  console.error("Error: MONGODB_URI is not set. Add it to .env or .env.local first.");
  process.exit(1);
}

const dbName = process.env.MONGODB_DB?.trim() || "taif_bookstore";
const collectionName = process.env.MONGODB_COLLECTION?.trim() || "books";

async function seed() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    let upserted = 0;
    for (const book of books) {
      await collection.updateOne(
        { id: book.id },
        {
          $set: {
            ...book,
            image: book.image ?? "",
          },
        },
        { upsert: true },
      );
      upserted += 1;
    }

    await collection.createIndex({ slug: 1 }, { unique: true });
    await collection.createIndex({ id: 1 }, { unique: true });
    await collection.createIndex({ category: 1 });

    console.log(`Seeded ${upserted} books into ${dbName}.${collectionName}`);
  } finally {
    await client.close();
  }
}

seed().catch((error) => {
  console.error("Failed to seed books:", error);
  process.exit(1);
});
