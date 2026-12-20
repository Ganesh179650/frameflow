"use client";

import { useState } from "react";
import { Check, Copy, RefreshCw, User, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/features/assistant/markdown";
import { cn } from "@/lib/utils";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  error?: boolean;
}

interface Props {
  message: ChatMessage;
  onRegenerate?: () => void;
}

export function ChatMessageView({ message, onRegenerate }: Props) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  async function copy() {
    await navigator.clipboard.writeText(message.content).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          isUser ? "bg-primary text-primary-foreground" : "bg-accent-soft text-accent",
        )}
        aria-hidden="true"
      >
        {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
      </div>
      <div className={cn("min-w-0 max-w-[85%] space-y-1.5", isUser && "flex flex-col items-end")}>
        {isUser ? (
          <div className="rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
            {message.content}
          </div>
        ) : (
          <div
            className="rounded-2xl rounded-tl-sm border border-border/60 bg-surface/70 px-4 py-3"
            aria-live={message.streaming ? "polite" : undefined}
            aria-busy={message.streaming || undefined}
          >
            {message.content ? (
              <Markdown content={message.content} />
            ) : message.streaming ? (
              <span className="inline-flex gap-1" aria-label="Assistant is typing">
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-accent" />
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-accent [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-accent [animation-delay:300ms]" />
              </span>
            ) : null}
            {message.error ? (
              <p className="mt-2 text-sm text-danger">{message.content || "Something went wrong."}</p>
            ) : null}
            {message.streaming ? <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-accent" aria-hidden /> : null}
          </div>
        )}
        {!isUser && message.content && !message.streaming ? (
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={copy}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            {onRegenerate ? (
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onRegenerate}>
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
