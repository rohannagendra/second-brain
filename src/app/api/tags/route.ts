import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tags, noteTags } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET() {
  try {
    const results = db
      .select({
        id: tags.id,
        name: tags.name,
        color: tags.color,
        count: sql<number>`count(${noteTags.noteId})`,
      })
      .from(tags)
      .leftJoin(noteTags, eq(noteTags.tagId, tags.id))
      .groupBy(tags.id)
      .all();

    return NextResponse.json(results);
  } catch (error) {
    console.error("Error fetching tags:", error);
    return NextResponse.json(
      { error: "Failed to fetch tags" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, color } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    const result = db
      .insert(tags)
      .values({ name, color: color || "#6366f1" })
      .returning()
      .get();

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Error creating tag:", error);
    return NextResponse.json(
      { error: "Failed to create tag" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, color } = body;

    if (!id) {
      return NextResponse.json(
        { error: "ID is required" },
        { status: 400 }
      );
    }

    const result = db
      .update(tags)
      .set({
        ...(name && { name }),
        ...(color && { color }),
      })
      .where(eq(tags.id, id))
      .returning()
      .get();

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error updating tag:", error);
    return NextResponse.json(
      { error: "Failed to update tag" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "ID is required" },
        { status: 400 }
      );
    }

    db.delete(tags).where(eq(tags.id, parseInt(id))).run();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting tag:", error);
    return NextResponse.json(
      { error: "Failed to delete tag" },
      { status: 500 }
    );
  }
}
