"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, FileText, MessageSquare, Filter, X } from "lucide-react";
import Link from "next/link";

interface NoteResult {
  id: number;
  title: string;
  title_snippet?: string;
  content_snippet?: string;
  created_at: string;
  tags: Array<{ id: number; name: string; color: string }>;
}

interface ConvResult {
  id: number;
  title: string;
  matchingMessages: Array<{
    id: number;
    role: string;
    content_snippet: string;
    timestamp: string;
  }>;
}

interface SearchResults {
  notes: NoteResult[];
  conversations: ConvResult[];
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [results, setResults] = useState<SearchResults>({
    notes: [],
    conversations: [],
  });
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState<string>("all");
  const [tag, setTag] = useState("");
  const [allTags, setAllTags] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then(setAllTags);
  }, []);

  const doSearch = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setResults({ notes: [], conversations: [] });
        return;
      }
      setLoading(true);
      const params = new URLSearchParams({ q, limit: "30" });
      if (type !== "all") params.set("type", type);
      if (tag) params.set("tag", tag);

      try {
        const res = await fetch(`/api/search?${params}`);
        const data = await res.json();
        setResults(data);
      } catch {
        setResults({ notes: [], conversations: [] });
      } finally {
        setLoading(false);
      }
    },
    [type, tag]
  );

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) {
      setQuery(q);
      doSearch(q);
    }
  }, [searchParams, doSearch]);

  function handleSearch() {
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
      doSearch(query);
    }
  }

  const totalResults = results.notes.length + results.conversations.length;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Search</h1>
        <p className="text-muted-foreground mt-1">
          Find anything across your notes and conversations
        </p>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search your second brain..."
            className="pl-10 bg-card border-border h-11"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
        </div>
        <Button onClick={handleSearch} className="h-11">
          Search
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-11 w-11"
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter className="h-4 w-4" />
        </Button>
      </div>

      {showFilters && (
        <Card className="bg-card border-border">
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Type:</span>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger className="w-40 bg-background border-border h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="notes">Notes only</SelectItem>
                    <SelectItem value="conversations">
                      Conversations only
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {allTags.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Tag:</span>
                  <Select
                    value={tag || "none"}
                    onValueChange={(v) => setTag(v === "none" ? "" : v)}
                  >
                    <SelectTrigger className="w-40 bg-background border-border h-8">
                      <SelectValue placeholder="Any tag" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Any tag</SelectItem>
                      {allTags.map((t) => (
                        <SelectItem key={t.id} value={t.name}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {(type !== "all" || tag) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setType("all");
                    setTag("");
                  }}
                >
                  <X className="h-3 w-3 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <span className="text-muted-foreground">Searching...</span>
        </div>
      ) : query && totalResults === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Search className="h-12 w-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">
            No results for &quot;{query}&quot;
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {totalResults > 0 && (
            <p className="text-sm text-muted-foreground">
              {totalResults} result{totalResults !== 1 ? "s" : ""} found
            </p>
          )}

          {results.notes.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Notes ({results.notes.length})
              </h2>
              <div className="space-y-2">
                {results.notes.map((note) => (
                  <Link key={note.id} href={`/notes?id=${note.id}`}>
                    <Card className="bg-card border-border hover:bg-accent/30 transition-colors">
                      <CardContent className="py-3">
                        <h3
                          className="font-medium"
                          dangerouslySetInnerHTML={{
                            __html: note.title_snippet || note.title,
                          }}
                        />
                        {note.content_snippet && (
                          <p
                            className="text-sm text-muted-foreground mt-1"
                            dangerouslySetInnerHTML={{
                              __html: note.content_snippet,
                            }}
                          />
                        )}
                        <div className="flex gap-1 mt-2">
                          {note.tags?.map((t) => (
                            <Badge
                              key={t.id}
                              variant="secondary"
                              className="text-xs"
                            >
                              {t.name}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results.conversations.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Conversations ({results.conversations.length})
              </h2>
              <div className="space-y-2">
                {results.conversations.map((conv) => (
                  <Link
                    key={conv.id}
                    href={`/conversations?id=${conv.id}`}
                  >
                    <Card className="bg-card border-border hover:bg-accent/30 transition-colors">
                      <CardContent className="py-3">
                        <h3 className="font-medium">{conv.title}</h3>
                        {conv.matchingMessages.map((msg, i) => (
                          <div
                            key={i}
                            className="mt-2 text-sm text-muted-foreground flex gap-2"
                          >
                            <Badge
                              variant="secondary"
                              className="text-xs flex-shrink-0"
                            >
                              {msg.role}
                            </Badge>
                            <span
                              dangerouslySetInnerHTML={{
                                __html: msg.content_snippet,
                              }}
                            />
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full">
          <span className="text-muted-foreground">Loading...</span>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
