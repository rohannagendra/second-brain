"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import {
  MessageSquare,
  Plus,
  Clock,
  Search,
  Trash2,
  ArrowLeft,
  User,
  Bot,
  Send,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface Message {
  id: number;
  conversationId: number;
  role: string;
  content: string;
  timestamp: string;
}

interface Conversation {
  id: number;
  title: string;
  participants: string[];
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
  messages?: Message[];
}

function ConversationsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [newConvOpen, setNewConvOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [newMessageRole, setNewMessageRole] = useState("user");

  const convId = searchParams.get("id");

  const fetchConversations = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/conversations");
    const data = await res.json();
    setConversations(data.conversations);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (convId) {
      fetch(`/api/conversations/${convId}`)
        .then((r) => r.json())
        .then((data) => {
          if (!data.error) setSelected(data);
        });
    }
  }, [convId]);

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(search.toLowerCase())
  );

  async function createConversation() {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        participants: ["user", "assistant"],
      }),
    });
    if (res.ok) {
      setNewConvOpen(false);
      setNewTitle("");
      fetchConversations();
    }
  }

  async function addMessage() {
    if (!selected || !newMessage.trim()) return;
    const res = await fetch(`/api/conversations/${selected.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: newMessageRole,
        content: newMessage,
      }),
    });
    if (res.ok) {
      const msg = await res.json();
      setSelected({
        ...selected,
        messages: [...(selected.messages || []), msg],
      });
      setNewMessage("");
    }
  }

  async function deleteConversation(id: number) {
    if (!confirm("Delete this conversation?")) return;
    await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    setSelected(null);
    router.push("/conversations");
    fetchConversations();
  }

  if (selected) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-6 border-b border-border">
          <Button
            variant="ghost"
            size="sm"
            className="mb-3"
            onClick={() => {
              setSelected(null);
              router.push("/conversations");
            }}
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold">{selected.title}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDistanceToNow(new Date(selected.createdAt), {
                    addSuffix: true,
                  })}
                </span>
                <span>{selected.messages?.length || 0} messages</span>
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => deleteConversation(selected.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6">
          <div className="max-w-3xl mx-auto space-y-4">
            {selected.messages?.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "assistant" ? "" : "flex-row-reverse"}`}
              >
                <div
                  className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                    msg.role === "assistant"
                      ? "bg-chart-1/20"
                      : "bg-chart-2/20"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <Bot className="h-4 w-4 text-chart-1" />
                  ) : (
                    <User className="h-4 w-4 text-chart-2" />
                  )}
                </div>
                <div
                  className={`flex-1 max-w-[80%] rounded-lg px-4 py-3 ${
                    msg.role === "assistant"
                      ? "bg-card border border-border"
                      : "bg-chart-1/10 border border-chart-1/20"
                  }`}
                >
                  <MarkdownRenderer content={msg.content} />
                  <p className="text-xs text-muted-foreground mt-2">
                    {format(new Date(msg.timestamp), "MMM d, h:mm a")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-border">
          <div className="max-w-3xl mx-auto flex gap-2">
            <select
              className="bg-secondary text-secondary-foreground rounded-md px-3 py-2 text-sm border-none"
              value={newMessageRole}
              onChange={(e) => setNewMessageRole(e.target.value)}
            >
              <option value="user">User</option>
              <option value="assistant">Assistant</option>
            </select>
            <Input
              placeholder="Add a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="bg-card border-border"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  addMessage();
                }
              }}
            />
            <Button onClick={addMessage} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Conversations</h1>
          <p className="text-muted-foreground mt-1">
            Browse and manage your conversation threads
          </p>
        </div>
        <Dialog open={newConvOpen} onOpenChange={setNewConvOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1" />
              New Conversation
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>New Conversation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="bg-background border-border"
              />
              <Button onClick={createConversation} className="w-full">
                Create Conversation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Filter conversations..."
          className="pl-10 bg-card border-border"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <span className="text-muted-foreground">
            Loading conversations...
          </span>
        </div>
      ) : filteredConversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <MessageSquare className="h-12 w-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No conversations found</p>
          <p className="text-sm text-muted-foreground/60 mt-1">
            Create a new conversation or import from JSON
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredConversations.map((conv) => (
            <Card
              key={conv.id}
              className="bg-card border-border cursor-pointer hover:bg-accent/30 transition-colors"
              onClick={() => router.push(`/conversations?id=${conv.id}`)}
            >
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{conv.title}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-sm text-muted-foreground">
                        {conv.messageCount} messages
                      </span>
                      {conv.participants.length > 0 && (
                        <div className="flex gap-1">
                          {conv.participants.map((p, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="text-xs"
                            >
                              {p}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap ml-4 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(conv.updatedAt), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ConversationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full">
          <span className="text-muted-foreground">Loading...</span>
        </div>
      }
    >
      <ConversationsContent />
    </Suspense>
  );
}
