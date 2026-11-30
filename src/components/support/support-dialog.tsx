"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, Bot, CheckCircle2, Headphones, Send, Sparkles } from "lucide-react";
import { getDictionary } from "@/i18n";
import { submitSupportMessageAction } from "@/lib/actions/support";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type SupportMode = "choose" | "ai" | "human";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function SupportDialog() {
  const dict = getDictionary("om");
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SupportMode>("choose");

  // AI chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: dict.support.aiGreeting },
  ]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Human support state
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [humanError, setHumanError] = useState<string | null>(null);
  const [humanSuccess, setHumanSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, aiLoading]);

  function resetOnClose(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setMode("choose");
      setAiError(null);
      setHumanError(null);
      setHumanSuccess(false);
    }
  }

  async function sendAiMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || aiLoading) return;

    setAiError(null);
    const nextHistory: ChatMessage[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(nextHistory);
    setAiInput("");
    setAiLoading(true);

    try {
      const apiMessages = nextHistory.slice(-10);
      const res = await fetch("/api/support/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const payload = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !payload.reply) {
        setAiError(payload.error ?? dict.common.errorTitle);
        return;
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: payload.reply! },
      ]);
    } catch {
      setAiError(dict.common.errorTitle);
    } finally {
      setAiLoading(false);
    }
  }

  function handleHumanSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    setHumanError(null);

    startTransition(async () => {
      const res = await submitSupportMessageAction({
        senderName,
        senderEmail,
        subject,
        message,
      });

      if (!res.ok) {
        setHumanError(res.error ?? dict.common.errorTitle);
        return;
      }

      setHumanSuccess(true);
      setSenderName("");
      setSenderEmail("");
      setSubject("");
      setMessage("");
    });
  }

  return (
    <Dialog open={open} onOpenChange={resetOnClose}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Headphones className="size-4" aria-hidden="true" />
          <span>{dict.support.buttonLabel}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {mode !== "choose" && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={dict.support.backToChoices}
                onClick={() => {
                  setMode("choose");
                  setHumanSuccess(false);
                  setHumanError(null);
                  setAiError(null);
                }}
              >
                <ArrowLeft className="size-4" />
              </Button>
            )}
            <DialogTitle>{dict.support.dialogTitle}</DialogTitle>
          </div>
          {mode === "choose" && (
            <DialogDescription>{dict.support.dialogSubtitle}</DialogDescription>
          )}
        </DialogHeader>

        {mode === "choose" && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode("ai")}
              className="flex cursor-pointer flex-col items-start gap-2 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <Bot className="size-5 text-primary" aria-hidden="true" />
                <span>{dict.support.chooseAiTitle}</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {dict.support.chooseAiDesc}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("human")}
              className="flex cursor-pointer flex-col items-start gap-2 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <Headphones className="size-5 text-primary" aria-hidden="true" />
                <span>{dict.support.chooseHumanTitle}</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {dict.support.chooseHumanDesc}
              </p>
            </button>
          </div>
        )}

        {mode === "ai" && (
          <div className="mt-3 space-y-3">
            <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-border bg-background p-3">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={
                    msg.role === "user"
                      ? "ml-8 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"
                      : "mr-6 rounded-lg bg-muted px-3 py-2 text-sm whitespace-pre-wrap text-foreground"
                  }
                >
                  {msg.content}
                </div>
              ))}
              {aiLoading && (
                <div className="mr-6 inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                  <Sparkles className="size-3.5 animate-pulse" />
                  <span>{dict.support.aiThinking}</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {messages.length <= 1 && (
              <div className="flex flex-wrap gap-1.5">
                {dict.support.aiQuickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendAiMessage(prompt)}
                    className="cursor-pointer rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs text-foreground hover:border-primary hover:bg-secondary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {aiError && (
              <p role="alert" className="text-xs text-destructive">
                {aiError}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendAiMessage(aiInput);
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                maxLength={1000}
                placeholder={dict.support.aiPlaceholder}
                aria-label={dict.support.aiPlaceholder}
                disabled={aiLoading}
              />
              <Button
                type="submit"
                size="icon"
                disabled={aiLoading || aiInput.trim().length === 0}
                aria-label={dict.support.aiSend}
              >
                <Send className="size-4" />
              </Button>
            </form>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setMode("human")}
                className="cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                {dict.support.switchToHuman}
              </button>
            </div>
          </div>
        )}

        {mode === "human" && (
          <div className="mt-3">
            {humanSuccess ? (
              <div className="space-y-4 rounded-xl border border-accent-foreground/20 bg-accent p-5 text-accent-foreground">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="size-5" aria-hidden="true" />
                  <span>{dict.support.humanSuccessTitle}</span>
                </div>
                <p className="text-sm">{dict.support.humanSuccessBody}</p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => resetOnClose(false)}
                >
                  {dict.nav.closeMenu}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleHumanSubmit} className="space-y-3">
                {humanError && (
                  <p
                    role="alert"
                    className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {humanError}
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="support-name">
                      {dict.support.humanNameLabel}
                    </Label>
                    <Input
                      id="support-name"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={80}
                      placeholder={dict.support.humanNamePlaceholder}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="support-email">
                      {dict.support.humanEmailLabel}
                    </Label>
                    <Input
                      id="support-email"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      required
                      maxLength={254}
                      placeholder={dict.support.humanEmailPlaceholder}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="support-subject">
                    {dict.support.humanSubjectLabel}
                  </Label>
                  <Input
                    id="support-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                    minLength={3}
                    maxLength={140}
                    placeholder={dict.support.humanSubjectPlaceholder}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="support-message">
                    {dict.support.humanMessageLabel}
                  </Label>
                  <Textarea
                    id="support-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    minLength={5}
                    maxLength={2000}
                    rows={4}
                    placeholder={dict.support.humanMessagePlaceholder}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? dict.common.loading : dict.support.humanSubmit}
                </Button>
              </form>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
