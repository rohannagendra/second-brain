import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notes, noteTags, tags } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const note = db
      .select()
      .from(notes)
      .where(eq(notes.id, parseInt(id)))
      .get();

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    const notesTagRows = db
      .select({ name: tags.name, color: tags.color, id: tags.id })
      .from(noteTags)
      .innerJoin(tags, eq(tags.id, noteTags.tagId))
      .where(eq(noteTags.noteId, note.id))
      .all();

    return NextResponse.json({ ...note, tags: notesTagRows });
  } catch (error) {
    console.error("Error fetching note:", error);
    return NextResponse.json(
      { error: "Failed to fetch note" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, content, tags: tagNames } = body;

    const result = db
      .update(notes)
      .set({
        ...(title && { title }),
        ...(content !== undefined && { content }),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(notes.id, parseInt(id)))
      .returning()
      .get();

    if (!result) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    // Update tags if provided
    if (tagNames && Array.isArray(tagNames)) {
      // Remove existing tags
      db.delete(noteTags).where(eq(noteTags.noteId, result.id)).run();

      // Add new tags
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

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error updating note:", error);
    return NextResponse.json(
      { error: "Failed to update note" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    db.delete(notes).where(eq(notes.id, parseInt(id))).run();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting note:", error);
    return NextResponse.json(
      { error: "Failed to delete note" },
      { status: 500 }
    );
  }
}
