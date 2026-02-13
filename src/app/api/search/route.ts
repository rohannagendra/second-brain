import { NextRequest, NextResponse } from "next/server";
import { db, sqlite } from "@/lib/db";
import { notes, conversations, messages, noteTags, tags } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");
    const type = searchParams.get("type"); // 'notes' | 'conversations' | null (both)
    const dateFrom = searchParams.get("from");
    const dateTo = searchParams.get("to");
    const tag = searchParams.get("tag");
    const limit = parseInt(searchParams.get("limit") || "20");

    if (!query) {
      return NextResponse.json(
        { error: "Query parameter 'q' is required" },
        { status: 400 }
      );
    }

    const results: {
      notes: Array<Record<string, unknown>>;
      conversations: Array<Record<string, unknown>>;
    } = { notes: [], conversations: [] };

    // Search notes
    if (!type || type === "notes") {
      const ftsQuery = query
        .split(/\s+/)
        .map((term) => `"${term}"`)
        .join(" OR ");

      const noteResults = sqlite
        .prepare(
          `
        SELECT n.*, snippet(notes_fts, 0, '<mark>', '</mark>', '...', 32) as title_snippet,
               snippet(notes_fts, 1, '<mark>', '</mark>', '...', 64) as content_snippet
        FROM notes_fts
        JOIN notes n ON n.id = notes_fts.rowid
        WHERE notes_fts MATCH ?
        ORDER BY rank
        LIMIT ?
      `
        )
        .all(ftsQuery, limit) as Array<Record<string, unknown>>;

      // Apply additional filters
      let filteredNotes = noteResults;

      if (dateFrom) {
        filteredNotes = filteredNotes.filter(
          (n) => (n.created_at as string) >= dateFrom
        );
      }
      if (dateTo) {
        filteredNotes = filteredNotes.filter(
          (n) => (n.created_at as string) <= dateTo
        );
      }

      // Get tags for each note
      if (tag) {
        const taggedNoteIds = db
          .select({ noteId: noteTags.noteId })
          .from(noteTags)
          .innerJoin(tags, eq(tags.id, noteTags.tagId))
          .where(eq(tags.name, tag))
          .all()
          .map((r) => r.noteId);

        filteredNotes = filteredNotes.filter((n) =>
          taggedNoteIds.includes(n.id as number)
        );
      }

      // Add tags to results
      results.notes = filteredNotes.map((note) => {
        const notesTagRows = db
          .select({ name: tags.name, color: tags.color, id: tags.id })
          .from(noteTags)
          .innerJoin(tags, eq(tags.id, noteTags.tagId))
          .where(eq(noteTags.noteId, note.id as number))
          .all();
        return { ...note, tags: notesTagRows };
      });
    }

    // Search conversations/messages
    if (!type || type === "conversations") {
      const ftsQuery = query
        .split(/\s+/)
        .map((term) => `"${term}"`)
        .join(" OR ");

      const messageResults = sqlite
        .prepare(
          `
        SELECT m.*, c.title as conversation_title, c.id as conv_id,
               snippet(messages_fts, 0, '<mark>', '</mark>', '...', 64) as content_snippet
        FROM messages_fts
        JOIN messages m ON m.id = messages_fts.rowid
        JOIN conversations c ON c.id = m.conversation_id
        WHERE messages_fts MATCH ?
        ORDER BY rank
        LIMIT ?
      `
        )
        .all(ftsQuery, limit) as Array<Record<string, unknown>>;

      // Group by conversation
      const convMap = new Map<number, Record<string, unknown>>();
      for (const msg of messageResults) {
        const convId = msg.conv_id as number;
        if (!convMap.has(convId)) {
          convMap.set(convId, {
            id: convId,
            title: msg.conversation_title,
            matchingMessages: [],
          });
        }
        (
          convMap.get(convId)!.matchingMessages as Array<Record<string, unknown>>
        ).push({
          id: msg.id,
          role: msg.role,
          content_snippet: msg.content_snippet,
          timestamp: msg.timestamp,
        });
      }

      results.conversations = Array.from(convMap.values());
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
