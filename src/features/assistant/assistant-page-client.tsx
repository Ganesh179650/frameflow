"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { ChatMessageView, type ChatMessage } from "@/features/assistant/chat-message";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useProjects } from "@/features/projects/queries";
import { toast } from "@/components/ui/sonner";
import { Send, Square, Plus, Trash2, Sparkles } from "lucide-react";
import { cn, formatRelative } from "@/lib/utils";

interface ConversationSummary { id: string; title: string; updatedAt: string }
interface ConversationDetail { id: string; title: string; messages: Array<{ role: "user" | "assistant"; content: string }> }

const SUGGESTED = [
  "What is at risk this week?",
  "Which projects are off track and why?",
  "Summarise overdue tasks by project",
  "What UI issues need attention first?",
];

let msgId = 0;
const nextId = () => `m${++msgId}_${Date.now()}`;

export default function AssistantPageClient() {
  const qc = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { data: projectsData } = useProjects({ limit: 100 });
  const projects = projectsData?.data ?? [];
  const [projectContext, setProjectContext] = useState("");

  const { data: convosData, isLoading: convosLoading } = useQuery({
    queryKey: ["ai-conversations"],
    queryFn: () => apiFetch<{ data: ConversationSummary[] }>("/api/ai/conversations"),
  });
  const conversations = convosData?.data ?? [];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const loadConversation = useCallback(async (id: string) => {
    setError(null);
    try {
      const convo = await apiFetch<{ data: ConversationDetail }>(`/api/ai/conversations/${id}`);
      setConversationId(id);
      setMessages(
        convo.data.messages.map((m) => ({ id: nextId(), role: m.role, content: m.content })),
      );
    } catch {
      toast.error("Could not load conversation");
    }
  }, []);

  const send = useCallback(
    async (text: string, regenerate = false) => {
      const content = text.trim();
      if (!content || streaming) return;
      setError(null);

      let history = messages;
      let payloadText = content;
      if (regenerate) {
        // drop trailing assistant message(s), resend the last user message
        const lastUser = [...messages].reverse().find((m) => m.role === "user");
        if (!lastUser) return;
        const lastUserIdx = messages.lastIndexOf(lastUser);
        history = messages.slice(0, lastUserIdx + 1);
        payloadText = lastUser.content;
      }
      const userMsg: ChatMessage | null = regenerate
        ? null
        : { id: nextId(), role: "user", content };
      const assistantMsg: ChatMessage = { id: nextId(), role: "assistant", content: "", streaming: true };
      history = [...history, ...(userMsg ? [userMsg] : []), assistantMsg];
      setMessages(history);
      if (!regenerate) setInput("");

      const controller = new AbortController();
      abortRef.current = controller;
      setStreaming(true);

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: payloadText,
            conversationId: conversationId ?? undefined,
            ...(projectContext ? { projectContext } : {}),
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const body = await res.json().catch(() => null);
          throw new Error(
            (body as { error?: { message?: string } })?.error?.message ??
              `Request failed (${res.status})`,
          );
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let assistantText = "";
        let convId = conversationId;

        const updateMsg = (patch: Partial<ChatMessage>) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsg.id ? { ...m, ...patch } : m)),
          );
        };

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";
          for (const evt of events) {
            const eventMatch = evt.match(/^event: (\w+)/m);
            const dataMatch = evt.match(/^data: (.+)$/m);
            if (!eventMatch || !dataMatch) continue;
            const event = eventMatch[1];
            let data: Record<string, unknown> = {};
            try {
              data = JSON.parse(dataMatch[1]);
            } catch {
              continue;
            }
            if (event === "meta" && typeof data.conversationId === "string") {
              convId = data.conversationId;
            } else if (event === "token" && typeof data.text === "string") {
              assistantText += data.text;
              updateMsg({ content: assistantText });
            } else if (event === "error") {
              throw new Error(typeof data.message === "string" ? data.message : "AI error");
            }
          }
        }
        updateMsg({ streaming: false });
        if (convId && convId !== conversationId) {
          setConversationId(convId);
          qc.invalidateQueries({ queryKey: ["ai-conversations"] });
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsg.id ? { ...m, streaming: false } : m)),
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, streaming: false, error: true, content: err instanceof Error ? err.message : "Request failed" }
                : m,
            ),
          );
          setError(err instanceof Error ? err.message : "Request failed");
        }
      } finally {
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [messages, streaming, conversationId, projectContext, qc],
  );

  function stop() {
    abortRef.current?.abort();
    setStreaming(false);
    setMessages((prev) => prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  }

  function newChat() {
    setMessages([]);
    setConversationId(null);
    setError(null);
  }

  async function deleteConversation(id: string) {
    try {
      await apiFetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
      qc.invalidateQueries({ queryKey: ["ai-conversations"] });
      if (conversationId === id) newChat();
    } catch {
      toast.error("Could not delete conversation");
    }
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && !m.streaming);

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Conversation sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col gap-2 md:flex" aria-label="Conversations">
        <Button variant="outline" size="sm" onClick={newChat} className="justify-start">
          <Plus className="h-4 w-4" /> New chat
        </Button>
        <div className="flex-1 space-y-1 overflow-y-auto scrollbar-thin">
          {convosLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
          ) : conversations.length === 0 ? (
            <p className="p-3 text-xs text-muted-foreground">No conversations yet.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                className={cn(
                  "group flex items-center gap-1 rounded-lg px-2 py-2 text-sm transition-colors",
                  conversationId === c.id ? "bg-accent-soft text-accent" : "hover:bg-muted",
                )}
              >
                <button
                  className="min-w-0 flex-1 truncate text-left"
                  onClick={() => loadConversation(c.id)}
                  title={c.title}
                >
                  {c.title}
                </button>
                <span className="shrink-0 text-[10px] text-muted-foreground">{formatRelative(c.updatedAt)}</span>
                <button
                  onClick={() => deleteConversation(c.id)}
                  className="hidden shrink-0 rounded p-1 text-muted-foreground hover:text-danger group-hover:block"
                  aria-label={`Delete conversation ${c.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Chat panel */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <PageHeader
          title="AI Assistant"
          description="Answers grounded in your organisation's real project data"
          actions={
            projects.length > 0 ? (
              <Select value={projectContext} onValueChange={setProjectContext}>
                <SelectTrigger className="w-48" aria-label="Project context"><SelectValue placeholder="All projects" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All projects</SelectItem>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : null
          }
        />

        <Card className="flex min-h-0 flex-1 flex-col">
          <CardContent className="flex min-h-0 flex-1 flex-col p-0">
            <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6 scrollbar-thin" aria-live="off">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Ask about your delivery</h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                      I can see your projects, tasks and UI reviews. Try one of these:
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {SUGGESTED.map((s) => (
                      <Button key={s} variant="outline" size="sm" onClick={() => send(s)}>
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <ChatMessageView
                    key={m.id}
                    message={m}
                    onRegenerate={m.id === lastAssistant?.id && !streaming ? () => send("", true) : undefined}
                  />
                ))
              )}
              {error ? (
                <div className="rounded-lg border border-danger/40 bg-danger-soft/50 px-4 py-3 text-sm text-danger" role="alert">
                  {error}
                  <Button variant="outline" size="sm" className="ml-3" onClick={() => lastAssistant && send("", true)}>
                    Retry
                  </Button>
                </div>
              ) : null}
            </div>

            <form
              className="border-t border-border/60 p-3 sm:p-4"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <div className="flex items-end gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  placeholder="Ask about projects, tasks, risks… (Enter to send, Shift+Enter for newline)"
                  aria-label="Message the assistant"
                  rows={2}
                  className="max-h-40 min-h-[44px] resize-none"
                  disabled={streaming}
                />
                {streaming ? (
                  <Button type="button" variant="outline" size="icon" onClick={stop} aria-label="Stop generating">
                    <Square className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Send message">
                    <Send className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
