import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notes, noteTags, tags, settings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import fs from "fs";
import path from "path";
import matter from "gray-matter";

function expandPath(p: string): string {
  if (p.startsWith("~")) {
    return path.join(process.env.HOME || "", p.slice(1));
  }
  return path.resolve(p);
}

function findMarkdownFiles(dir: string): string[] {
  const files: string[] = [];
  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith(".")) {
      files.push(...findMarkdownFiles(fullPath));
    } else if (
      entry.isFile() &&
      (entry.name.endsWith(".md") || entry.name.endsWith(".mdx"))
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    let syncDir =
      body.directory ||
      db.select().from(settings).where(eq(settings.key, "sync_directory")).get()
        ?.value ||
      process.env.MEMORY_DIR ||
      "";

    if (!syncDir) {
      return NextResponse.json(
        { error: "No sync directory configured" },
        { status: 400 }
      );
    }

    syncDir = expandPath(syncDir);

    if (!fs.existsSync(syncDir)) {
      return NextResponse.json(
        { error: `Directory not found: ${syncDir}` },
        { status: 404 }
      );
    }

    const mdFiles = findMarkdownFiles(syncDir);
    let imported = 0;
    let updated = 0;
    let skipped = 0;

    for (const filePath of mdFiles) {
      try {
        const raw = fs.readFileSync(filePath, "utf-8");
        const { data: frontmatter, content } = matter(raw);
        const stat = fs.statSync(filePath);

        const title =
          frontmatter.title ||
          path.basename(filePath, path.extname(filePath));
        const fileTags: string[] = frontmatter.tags || [];

        // Check if note already exists by source path
        const existing = db
          .select()
          .from(notes)
          .where(eq(notes.sourcePath, filePath))
          .get();

        if (existing) {
          // Update if file was modified after last sync
          if (stat.mtime.toISOString() > existing.updatedAt) {
            db.update(notes)
              .set({
                title,
                content,
                updatedAt: stat.mtime.toISOString(),
              })
              .where(eq(notes.id, existing.id))
              .run();

            // Update tags
            db.delete(noteTags).where(eq(noteTags.noteId, existing.id)).run();
            for (const tagName of fileTags) {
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
                .values({ noteId: existing.id, tagId: tag.id })
                .run();
            }
            updated++;
          } else {
            skipped++;
          }
        } else {
          // Create new note
          const newNote = db
            .insert(notes)
            .values({
              title,
              content,
              sourcePath: filePath,
              createdAt: stat.birthtime.toISOString(),
              updatedAt: stat.mtime.toISOString(),
            })
            .returning()
            .get();

          for (const tagName of fileTags) {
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
              .values({ noteId: newNote.id, tagId: tag.id })
              .run();
          }
          imported++;
        }
      } catch (e) {
        console.error(`Error processing ${filePath}:`, e);
        skipped++;
      }
    }

    // Save sync directory setting
    db.insert(settings)
      .values({ key: "sync_directory", value: syncDir })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: syncDir },
      })
      .run();

    return NextResponse.json({
      directory: syncDir,
      filesFound: mdFiles.length,
      imported,
      updated,
      skipped,
    });
  } catch (error) {
    console.error("Sync error:", error);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
