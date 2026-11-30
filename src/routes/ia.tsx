import { HistoryError } from "@/components/history-error";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useChat } from "@ai-sdk/react";
import { type UIMessage } from "ai";
import { createChatTransport } from "@/lib/chat-transport";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { clearConversation, listMessages, saveMessages } from "@/lib/ethan.functions";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";

import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";

import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";

import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/ia")({
  ssr: false,

  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      throw redirect({ to: "/auth" });
    }
  },

  head: () => ({
    meta: [
      {
        title: "ETHAN Builder — Construire l'application",
      },
      {
        name: "description",
        content:
          "Espace de construction et d'évolution du Command Center ETHAN.",
      },
      { property: "og:title", content: "ETHAN Builder — Construire l'application" },
      { property: "og:description", content: "Les demandes d'évolution de ton Command Center ETHAN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),

  component: BuilderChat,
});

const STORAGE_KEY = "ethan-builder-messages";

const SUGGESTIONS = [
  "Audite le Command Center et donne-moi les 5 corrections prioritaires.",
  "Construis un vrai module Prospection connecté à Supabase.",
  "Améliore le Dashboard pour qu'il soit piloté par les priorités réelles.",
  "Donne-moi l'architecture pour rendre le Builder capable de modifier GitHub.",
];

function BuilderChat() {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState("");

  const transport = useMemo(
    createChatTransport,
    [],
  );

  const {
    messages,
    sendMessage,
    status,
    setMessages,
  } = useChat({
    id: "ethan-builder",
    transport,

    onError: (e) =>
      toast.error(
        e.message || "Le Builder n'a pas pu répondre.",
      ),
  });

  const busy =
    status === "submitted" ||
    status === "streaming";

  const fetchMessages = useServerFn(listMessages);
  const persist = useServerFn(saveMessages);
  const wipe = useServerFn(clearConversation);
  const history = useQuery({
    queryKey: ["ethan", "messages", "builder"],
    queryFn: () => fetchMessages({ data: { channel: "builder" } }),
  });

  const persisted = useRef(new Set<string>());
  // Restaure l'historique Builder depuis la base.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || !history.isSuccess) return;
    restored.current = true;
    localStorage.removeItem(STORAGE_KEY);
    const rows = history.data ?? [];
    rows.forEach((m) => persisted.current.add(m.id));
    if (rows.length) {
      setMessages(
        rows.map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          parts: [{ type: "text" as const, text: m.content }],
        })),
      );
    }
    textareaRef.current?.focus();
  }, [history.isSuccess, history.data, setMessages]);

  // Enregistre chaque échange complet.
  useEffect(() => {
    if (status !== "ready" || messages.length < 2) return;
    const last = messages[messages.length - 1];
    const prev = messages[messages.length - 2];
    if (last.role !== "assistant" || prev.role !== "user") return;
    if (persisted.current.has(last.id)) return;
    const a = textOf(last);
    const u = textOf(prev);
    if (!a || !u) return;
    persisted.current.add(last.id);
    void persist({
      data: { channel: "builder", messages: [{ role: "user", content: u }, { role: "assistant", content: a }] },
    }).catch(() => toast.error("Échange non enregistré."));
  }, [messages, status, persist]);

  function send(text: string) {
    const value = text.trim();

    if (!value || busy || !restored.current) return;

    setInput("");

    void sendMessage(
      { text: value },
      {
        body: {
          mode: "builder",
        },
      },
    );
  }

  return (
    <main className="flex h-[calc(100svh-3.5rem)] flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            ETHAN Builder
          </h1>

          <p className="text-xs text-muted-foreground">
            Construis et fais évoluer le Command Center avec ton ingénieur IA.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void wipe({ data: { channel: "builder" } });
            setMessages([]);
            persisted.current.clear();
          }}
        >
          Nouvelle session
        </Button>
      </header>

      <Conversation className="flex-1">
        <ConversationContent className="mx-auto w-full max-w-4xl">
          {messages.length === 0 && (
            <div className="py-10">
              <p className="text-sm text-muted-foreground">
                Décris ce que tu veux construire. Le Builder connaît
                l'architecture actuelle, les routes, Supabase, Gemini et
                les principaux modules ETHAN.
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-lg border border-border p-3 text-left text-xs hover:bg-accent"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <Message from={m.role} key={m.id}>
              <MessageContent>
                {m.parts
                  .filter((p) => p.type.startsWith("tool-"))
                  .map((p, i) => (
                    <p key={i} className="text-xs text-muted-foreground">
                      {("state" in p && p.state === "output-error")
                        ? "La modification a échoué."
                        : p.type === "tool-list_files"
                        ? "Analyse de l'application…"
                        : p.type === "tool-read_file"
                          ? "Lecture d'un écran…"
                          : ("state" in p && p.state === "output-available")
                            ? "Modification enregistrée sur GitHub — mise en ligne non vérifiée."
                            : "Préparation de la modification…"}
                    </p>
                  ))}
                <MessageResponse>
                  {textOf(m)}
                </MessageResponse>
              </MessageContent>
            </Message>
          ))}

          {status === "submitted" && (
            <Shimmer>
              Le Builder travaille…
            </Shimmer>
          )}
        </ConversationContent>

        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border px-6 py-4">
        <div className="mx-auto w-full max-w-4xl">
          {history.isError && <HistoryError onRetry={() => void history.refetch()} />}
          <PromptInput
            onSubmit={(_, e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <PromptInputTextarea
              ref={textareaRef}
              value={input}
              onChange={(e) =>
                setInput(e.target.value)
              }
              placeholder="Qu'est-ce qu'on construit ?"
              autoFocus
            />

            <PromptInputFooter className="justify-end">
              <PromptInputSubmit
                status={status}
                disabled={!input.trim() || busy || !history.isSuccess}
              />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </div>
    </main>
  );
}

function textOf(message: UIMessage): string {
  return message.parts
    .map((p) =>
      p.type === "text"
        ? p.text
        : "",
    )
    .join("")
    .trim();
}
