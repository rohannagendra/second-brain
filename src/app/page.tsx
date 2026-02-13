"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  FileText,
  MessageSquare,
  Tag,
  Clock,
  Search,
  MessagesSquare,
  Brain,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Stats {
  counts: {
    notes: number;
    conversations: number;
    messages: number;
    tags: number;
  };
  recentNotes: Array<{ id: number; title: string; updatedAt: string }>;
  recentConversations: Array<{
    id: number;
    title: string;
    updatedAt: string;
  }>;
}

interface TagData {
  id: number;
  name: string;
  color: string;
  count: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [tags, setTags] = useState<TagData[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/stats").then((r) => r.json()),
      fetch("/api/tags").then((r) => r.json()),
    ])
      .then(([statsData, tagsData]) => {
        setStats(statsData);
        setTags(tagsData);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Brain className="h-6 w-6 animate-pulse" />
          <span>Loading your brain...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Your knowledge at a glance
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Quick search... (Cmd+K)"
          className="pl-10 bg-card border-border h-11"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && searchQuery) {
              window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`;
            }
          }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-chart-1/10">
                <FileText className="h-5 w-5 text-chart-1" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.counts.notes || 0}</p>
                <p className="text-xs text-muted-foreground">Notes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-chart-2/10">
                <MessageSquare className="h-5 w-5 text-chart-2" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats?.counts.conversations || 0}
                </p>
                <p className="text-xs text-muted-foreground">Conversations</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-chart-4/10">
                <MessagesSquare className="h-5 w-5 text-chart-4" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats?.counts.messages || 0}
                </p>
                <p className="text-xs text-muted-foreground">Messages</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-chart-3/10">
                <Tag className="h-5 w-5 text-chart-3" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.counts.tags || 0}</p>
                <p className="text-xs text-muted-foreground">Tags</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="bg-card border-border lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Recent Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats?.recentNotes.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No notes yet. Sync files or create a note.
              </p>
            )}
            {stats?.recentNotes.map((note) => (
              <Link
                key={note.id}
                href={`/notes?id=${note.id}`}
                className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-accent/50 transition-colors group"
              >
                <span className="text-sm truncate group-hover:text-foreground text-foreground/80">
                  {note.title}
                </span>
                <span className="text-xs text-muted-foreground whitespace-nowrap ml-2 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(note.updatedAt), {
                    addSuffix: true,
                  })}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              Recent Conversations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats?.recentConversations.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No conversations yet.
              </p>
            )}
            {stats?.recentConversations.map((conv) => (
              <Link
                key={conv.id}
                href={`/conversations?id=${conv.id}`}
                className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-accent/50 transition-colors group"
              >
                <span className="text-sm truncate group-hover:text-foreground text-foreground/80">
                  {conv.title}
                </span>
                <span className="text-xs text-muted-foreground whitespace-nowrap ml-2 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(conv.updatedAt), {
                    addSuffix: true,
                  })}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              Tags
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tags.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No tags yet.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Link key={tag.id} href={`/notes?tag=${tag.name}`}>
                  <Badge
                    variant="secondary"
                    className="cursor-pointer hover:bg-accent transition-colors"
                    style={{ borderColor: tag.color + "40" }}
                  >
                    <span
                      className="w-2 h-2 rounded-full mr-1.5"
                      style={{ backgroundColor: tag.color }}
                    />
                    {tag.name}
                    <span className="ml-1.5 text-muted-foreground">
                      {tag.count}
                    </span>
                  </Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
