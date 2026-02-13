import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { conversations, messages } from "@/lib/db/schema";
import { desc, eq, sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    const results = db
      .select()
      .from(conversations)
      .orderBy(desc(conversations.updatedAt))
      .limit(limit)
      .offset(offset)
      .all();

    // Get message count for each conversation
    const convsWithCount = results.map((conv) => {
      const count = db
        .select({ count: sql<number>`count(*)` })
        .from(messages)
        .where(eq(messages.conversationId, conv.id))
        .get();
      return {
        ...conv,
        participants: JSON.parse(conv.participants),
        messageCount: count?.count || 0,
      };
    });

    const countResult = db
      .select({ count: sql<number>`count(*)` })
      .from(conversations)
      .get();

    return NextResponse.json({
      conversations: convsWithCount,
      total: countResult?.count || 0,
    });
  } catch (error) {
    console.error("Error fetching conversations:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, participants, messages: msgs } = body;

    if (!title) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const conv = db
      .insert(conversations)
      .values({
        title,
        participants: JSON.stringify(participants || []),
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();

    // Insert messages if provided
    if (msgs && Array.isArray(msgs)) {
      for (const msg of msgs) {
        db.insert(messages)
          .values({
            conversationId: conv.id,
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp || now,
          })
          .run();
      }
    }

    return NextResponse.json(
      { ...conv, participants: JSON.parse(conv.participants) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating conversation:", error);
    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 }
    );
  }
}
