"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { FileText, MessageSquare, Search } from "lucide-react";

interface SearchResult {
  notes: Array<{
    id: number;
    title: string;
    content_snippet?: string;
  }>;
  conversations: Array<{
    id: number;
    title: string;
    matchingMessages?: Array<{ content_snippet: string }>;
  }>;
}

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult>({
    notes: [],
    conversations: [],
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults({ notes: [], conversations: [] });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(q)}&limit=8`
      );
      const data = await res.json();
      setResults(data);
    } catch {
      setResults({ notes: [], conversations: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 250);
    return () => clearTimeout(timer);
  }, [query, search]);

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Search notes, conversations..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {loading ? "Searching..." : "No results found."}
        </CommandEmpty>
        {results.notes.length > 0 && (
          <CommandGroup heading="Notes">
            {results.notes.map((note) => (
              <CommandItem
                key={`note-${note.id}`}
                onSelect={() => {
                  router.push(`/notes?id=${note.id}`);
                  setOpen(false);
                }}
              >
                <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>{note.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.conversations.length > 0 && (
          <CommandGroup heading="Conversations">
            {results.conversations.map((conv) => (
              <CommandItem
                key={`conv-${conv.id}`}
                onSelect={() => {
                  router.push(`/conversations?id=${conv.id}`);
                  setOpen(false);
                }}
              >
                <MessageSquare className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>{conv.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading="Actions">
          <CommandItem
            onSelect={() => {
              router.push(`/search?q=${encodeURIComponent(query)}`);
              setOpen(false);
            }}
          >
            <Search className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Search for &quot;{query || "..."}&quot;</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
