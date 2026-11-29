import { getAllBooks } from "@/lib/books-db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const books = await getAllBooks();
    return Response.json(
      { books },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch books from MongoDB";
    return Response.json({ error: message, books: [] }, { status: 500 });
  }
}
