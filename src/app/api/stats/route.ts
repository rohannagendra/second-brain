import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notes, conversations, messages, tags } from "@/lib/db/schema";
import { sql, desc } from "drizzle-orm";

export async function GET() {
  try {
    const noteCount = db
      .select({ count: sql<number>`count(*)` })
      .from(notes)
      .get();

    const convCount = db
      .select({ count: sql<number>`count(*)` })
      .from(conversations)
      .get();

    const msgCount = db
      .select({ count: sql<number>`count(*)` })
      .from(messages)
      .get();

    const tagCount = db
      .select({ count: sql<number>`count(*)` })
      .from(tags)
      .get();

    const recentNotes = db
      .select({
        id: notes.id,
        title: notes.title,
        updatedAt: notes.updatedAt,
      })
      .from(notes)
      .orderBy(desc(notes.updatedAt))
      .limit(5)
      .all();

    const recentConversations = db
      .select({
        id: conversations.id,
        title: conversations.title,
        updatedAt: conversations.updatedAt,
      })
      .from(conversations)
      .orderBy(desc(conversations.updatedAt))
      .limit(5)
      .all();

    return NextResponse.json({
      counts: {
        notes: noteCount?.count || 0,
        conversations: convCount?.count || 0,
        messages: msgCount?.count || 0,
        tags: tagCount?.count || 0,
      },
      recentNotes,
      recentConversations,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
