"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import {
  FileText,
  Plus,
  Clock,
  Search,
  Trash2,
  Edit3,
  ArrowLeft,
  Calendar,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface NoteTag {
  id: number;
  name: string;
  color: string;
}

interface Note {
  id: number;
  title: string;
  content: string;
  sourcePath: string | null;
  createdAt: string;
  updatedAt: string;
  tags: NoteTag[];
}

function NotesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "timeline">("list");
  const [newNoteOpen, setNewNoteOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTags, setNewTags] = useState("");

  const tag = searchParams.get("tag");
  const noteId = searchParams.get("id");

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tag) params.set("tag", tag);
    const res = await fetch(`/api/notes?${params}`);
    const data = await res.json();
    setNotes(data.notes);
    setLoading(false);
  }, [tag]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    if (noteId && notes.length > 0) {
      const note = notes.find((n) => n.id === parseInt(noteId));
      if (note) {
        setSelectedNote(note);
      } else {
        fetch(`/api/notes/${noteId}`)
          .then((r) => r.json())
          .then((data) => {
            if (!data.error) setSelectedNote(data);
          });
      }
    }
  }, [noteId, notes]);

  const filteredNotes = notes.filter(
    (note) =>
      note.title.toLowerCase().includes(search.toLowerCase()) ||
      note.content.toLowerCase().includes(search.toLowerCase())
  );

  async function createNote() {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        content: newContent,
        tags: newTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      setNewNoteOpen(false);
      setNewTitle("");
      setNewContent("");
      setNewTags("");
      fetchNotes();
    }
  }

  async function deleteNote(id: number) {
    if (!confirm("Delete this note?")) return;
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    setSelectedNote(null);
    fetchNotes();
  }

  async function saveEdit() {
    if (!selectedNote) return;
    await fetch(`/api/notes/${selectedNote.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: selectedNote.title,
        content: selectedNote.content,
      }),
    });
    setEditMode(false);
    fetchNotes();
  }

  const timelineGroups = filteredNotes.reduce(
    (groups, note) => {
      const date = format(new Date(note.createdAt), "yyyy-MM-dd");
      if (!groups[date]) groups[date] = [];
      groups[date].push(note);
      return groups;
    },
    {} as Record<string, Note[]>
  );

  if (selectedNote) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4"
          onClick={() => {
            setSelectedNote(null);
            setEditMode(false);
            router.push("/notes");
          }}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to notes
        </Button>

        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            {editMode ? (
              <Input
                value={selectedNote.title}
                onChange={(e) =>
                  setSelectedNote({ ...selectedNote, title: e.target.value })
                }
                className="text-2xl font-bold bg-transparent border-border mb-2"
              />
            ) : (
              <h1 className="text-2xl font-bold">{selectedNote.title}</h1>
            )}
            <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatDistanceToNow(new Date(selectedNote.updatedAt), {
                  addSuffix: true,
                })}
              </span>
              {selectedNote.sourcePath && (
                <span className="text-xs opacity-60 truncate max-w-xs">
                  {selectedNote.sourcePath}
                </span>
              )}
            </div>
            <div className="flex gap-1.5 mt-3">
              {selectedNote.tags.map((t) => (
                <Badge key={t.id} variant="secondary" className="text-xs">
                  <span
                    className="w-1.5 h-1.5 rounded-full mr-1"
                    style={{ backgroundColor: t.color }}
                  />
                  {t.name}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            {editMode ? (
              <>
                <Button size="sm" onClick={saveEdit}>
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditMode(false)}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditMode(true)}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => deleteNote(selectedNote.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        <Separator className="mb-6" />

        {editMode ? (
          <Textarea
            value={selectedNote.content}
            onChange={(e) =>
              setSelectedNote({ ...selectedNote, content: e.target.value })
            }
            className="min-h-[500px] font-mono text-sm bg-card border-border"
          />
        ) : (
          <MarkdownRenderer content={selectedNote.content} />
        )}
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notes</h1>
          {tag && (
            <p className="text-muted-foreground mt-1">
              Filtered by tag:{" "}
              <Badge variant="secondary" className="ml-1">
                {tag}
              </Badge>
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 bg-secondary rounded-md p-0.5">
            <Button
              size="sm"
              variant={viewMode === "list" ? "default" : "ghost"}
              className="h-7 text-xs"
              onClick={() => setViewMode("list")}
            >
              List
            </Button>
            <Button
              size="sm"
              variant={viewMode === "timeline" ? "default" : "ghost"}
              className="h-7 text-xs"
              onClick={() => setViewMode("timeline")}
            >
              Timeline
            </Button>
          </div>
          <Dialog open={newNoteOpen} onOpenChange={setNewNoteOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                New Note
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border max-w-lg">
              <DialogHeader>
                <DialogTitle>New Note</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="bg-background border-border"
                />
                <Textarea
                  placeholder="Content (Markdown supported)"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="bg-background border-border min-h-[200px] font-mono text-sm"
                />
                <Input
                  placeholder="Tags (comma separated)"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="bg-background border-border"
                />
                <Button onClick={createNote} className="w-full">
                  Create Note
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Filter notes..."
          className="pl-10 bg-card border-border"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <span className="text-muted-foreground">Loading notes...</span>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No notes found</p>
          <p className="text-sm text-muted-foreground/60 mt-1">
            Create a note or sync your markdown files
          </p>
        </div>
      ) : viewMode === "list" ? (
        <div className="grid gap-3">
          {filteredNotes.map((note) => (
            <Card
              key={note.id}
              className="bg-card border-border cursor-pointer hover:bg-accent/30 transition-colors"
              onClick={() => {
                setSelectedNote(note);
                router.push(`/notes?id=${note.id}`);
              }}
            >
              <CardContent className="py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{note.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {note.content.slice(0, 200)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      {note.tags.map((t) => (
                        <Badge
                          key={t.id}
                          variant="secondary"
                          className="text-xs"
                        >
                          {t.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap ml-4 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(note.updatedAt), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(timelineGroups)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([date, dateNotes]) => (
              <div key={date} className="relative pl-8">
                <div className="absolute left-0 top-0 bottom-0 w-px bg-border" />
                <div className="absolute left-[-4px] top-1 w-2 h-2 rounded-full bg-chart-1" />
                <div className="mb-3 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">
                    {format(new Date(date), "MMMM d, yyyy")}
                  </span>
                </div>
                <div className="space-y-2">
                  {dateNotes.map((note) => (
                    <Card
                      key={note.id}
                      className="bg-card border-border cursor-pointer hover:bg-accent/30 transition-colors"
                      onClick={() => {
                        setSelectedNote(note);
                        router.push(`/notes?id=${note.id}`);
                      }}
                    >
                      <CardContent className="py-3">
                        <h3 className="font-medium text-sm">{note.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                          {note.content.slice(0, 120)}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full">
          <span className="text-muted-foreground">Loading...</span>
        </div>
      }
    >
      <NotesContent />
    </Suspense>
  );
}
