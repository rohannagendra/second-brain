"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  FolderSync,
  RefreshCw,
  Settings2,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface SyncResult {
  directory: string;
  filesFound: number;
  imported: number;
  updated: number;
  skipped: number;
}

interface TagData {
  id: number;
  name: string;
  color: string;
  count: number;
}

export default function SettingsPage() {
  const [syncDir, setSyncDir] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState("");
  const [tags, setTags] = useState<TagData[]>([]);
  const [importData, setImportData] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState("");

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then(setTags);
  }, []);

  async function handleSync() {
    setSyncing(true);
    setSyncResult(null);
    setSyncError("");
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ directory: syncDir || undefined }),
      });
      const data = await res.json();
      if (data.error) {
        setSyncError(data.error);
      } else {
        setSyncResult(data);
      }
    } catch {
      setSyncError("Failed to sync");
    } finally {
      setSyncing(false);
    }
  }

  async function deleteTag(id: number) {
    await fetch(`/api/tags?id=${id}`, { method: "DELETE" });
    setTags(tags.filter((t) => t.id !== id));
  }

  async function handleImportConversations() {
    if (!importData.trim()) return;
    setImporting(true);
    setImportResult("");
    try {
      const data = JSON.parse(importData);
      const convs = Array.isArray(data) ? data : [data];
      let imported = 0;

      for (const conv of convs) {
        const res = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: conv.title || "Imported Conversation",
            participants: conv.participants || ["user", "assistant"],
            messages: conv.messages || [],
          }),
        });
        if (res.ok) imported++;
      }
      setImportResult(`Imported ${imported} conversation(s)`);
      setImportData("");
    } catch {
      setImportResult("Invalid JSON format");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Configure your Second Brain
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FolderSync className="h-5 w-5 text-muted-foreground" />
            File Sync
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="syncDir" className="text-sm">
              Sync Directory
            </Label>
            <div className="flex gap-2">
              <Input
                id="syncDir"
                placeholder="~/Documents/notes or ~/.openclaw/workspace"
                value={syncDir}
                onChange={(e) => setSyncDir(e.target.value)}
                className="bg-background border-border"
              />
              <Button
                onClick={handleSync}
                disabled={syncing}
                className="flex-shrink-0"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${syncing ? "animate-spin" : ""}`}
                />
                {syncing ? "Syncing..." : "Sync Now"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Recursively imports all .md and .mdx files. Supports front-matter
              tags.
            </p>
          </div>

          {syncResult && (
            <div className="bg-chart-2/10 border border-chart-2/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-chart-2 mb-2">
                <CheckCircle2 className="h-4 w-4" />
                Sync Complete
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-muted-foreground">Directory:</span>
                <span className="truncate">{syncResult.directory}</span>
                <span className="text-muted-foreground">Files found:</span>
                <span>{syncResult.filesFound}</span>
                <span className="text-muted-foreground">Imported:</span>
                <span>{syncResult.imported}</span>
                <span className="text-muted-foreground">Updated:</span>
                <span>{syncResult.updated}</span>
                <span className="text-muted-foreground">Skipped:</span>
                <span>{syncResult.skipped}</span>
              </div>
            </div>
          )}

          {syncError && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                <AlertCircle className="h-4 w-4" />
                {syncError}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Upload className="h-5 w-5 text-muted-foreground" />
            Import Conversations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm">JSON Data</Label>
            <Textarea
              placeholder={'[{"title": "My Chat", "messages": [{"role": "user", "content": "Hello"}, {"role": "assistant", "content": "Hi!"}]}]'}
              value={importData}
              onChange={(e) => setImportData(e.target.value)}
              className="bg-background border-border min-h-[120px] font-mono text-xs"
            />
            <Button
              onClick={handleImportConversations}
              disabled={importing}
              variant="secondary"
              className="w-full"
            >
              <Upload className="h-4 w-4 mr-2" />
              {importing ? "Importing..." : "Import Conversations"}
            </Button>
          </div>
          {importResult && (
            <p
              className={`text-sm ${importResult.includes("Invalid") ? "text-destructive" : "text-chart-2"}`}
            >
              {importResult}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-muted-foreground" />
            Tags
          </CardTitle>
        </CardHeader>
        <CardContent>
          {tags.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No tags yet
            </p>
          ) : (
            <div className="space-y-2">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  className="flex items-center justify-between py-2 px-3 rounded-md bg-background"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: tag.color }}
                    />
                    <span className="text-sm font-medium">{tag.name}</span>
                    <span className="text-xs text-muted-foreground">
                      ({tag.count} notes)
                    </span>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteTag(tag.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
