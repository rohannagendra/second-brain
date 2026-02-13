import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notes, noteTags, tags } from "@/lib/db/schema";
import { eq, desc, sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tag = searchParams.get("tag");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    let query;

    if (tag) {
      query = db
        .select({
          id: notes.id,
          title: notes.title,
          content: notes.content,
          sourcePath: notes.sourcePath,
          createdAt: notes.createdAt,
          updatedAt: notes.updatedAt,
        })
        .from(notes)
        .innerJoin(noteTags, eq(noteTags.noteId, notes.id))
        .innerJoin(tags, eq(tags.id, noteTags.tagId))
        .where(eq(tags.name, tag))
        .orderBy(desc(notes.updatedAt))
        .limit(limit)
        .offset(offset);
    } else {
      query = db
        .select()
        .from(notes)
        .orderBy(desc(notes.updatedAt))
        .limit(limit)
        .offset(offset);
    }

    const results = await query;

    // Get tags for each note
    const notesWithTags = await Promise.all(
      results.map(async (note) => {
        const notesTagRows = db
          .select({ name: tags.name, color: tags.color, id: tags.id })
          .from(noteTags)
          .innerJoin(tags, eq(tags.id, noteTags.tagId))
          .where(eq(noteTags.noteId, note.id))
          .all();
        return { ...note, tags: notesTagRows };
      })
    );

    const countResult = db
      .select({ count: sql<number>`count(*)` })
      .from(notes)
      .get();

    return NextResponse.json({
      notes: notesWithTags,
      total: countResult?.count || 0,
    });
  } catch (error) {
    console.error("Error fetching notes:", error);
    return NextResponse.json(
      { error: "Failed to fetch notes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, tags: tagNames, sourcePath } = body;

    if (!title) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const result = db
      .insert(notes)
      .values({
        title,
        content: content || "",
        sourcePath: sourcePath || null,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();

    // Handle tags
    if (tagNames && Array.isArray(tagNames)) {
      for (const tagName of tagNames) {
        let tag = db
          .select()
          .from(tags)
          .where(eq(tags.name, tagName))
          .get();
        if (!tag) {
          tag = db
            .insert(tags)
            .values({ name: tagName })
            .returning()
            .get();
        }
        db.insert(noteTags)
          .values({ noteId: result.id, tagId: tag.id })
          .run();
      }
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Error creating note:", error);
    return NextResponse.json(
      { error: "Failed to create note" },
      { status: 500 }
    );
  }
}
