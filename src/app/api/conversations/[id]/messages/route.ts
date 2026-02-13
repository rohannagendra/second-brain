import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { messages, conversations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { role, content } = body;

    if (!role || !content) {
      return NextResponse.json(
        { error: "Role and content are required" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const msg = db
      .insert(messages)
      .values({
        conversationId: parseInt(id),
        role,
        content,
        timestamp: now,
      })
      .returning()
      .get();

    // Update conversation timestamp
    db.update(conversations)
      .set({ updatedAt: now })
      .where(eq(conversations.id, parseInt(id)))
      .run();

    return NextResponse.json(msg, { status: 201 });
  } catch (error) {
    console.error("Error adding message:", error);
    return NextResponse.json(
      { error: "Failed to add message" },
      { status: 500 }
    );
  }
}
