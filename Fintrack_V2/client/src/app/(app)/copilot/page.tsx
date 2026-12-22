"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Mic, Square, CornerDownLeft, Volume2, VolumeX, Trash2 } from "lucide-react";
import { useSpeechController, type CopilotState } from "./useSpeechController";
import { CopilotAction } from "@/components/copilot/CopilotAction";
import { useCommandMessages, type ChatMsg } from "@/lib/copilot/useCommandMessages";

type Message = ChatMsg;

const STATUS_LABEL: Record<CopilotState, string> = {
  idle: "Ready",
  listening: "Listening…",
  thinking: "Looking at your numbers…",
  speaking: "Speaking",
};

const INITIAL_MESSAGE: Message = {
  role: "copilot",
  text: "Hi, I'm your Copilot. Ask me about your spending, budgets, goals or investments, by typing or with the mic.",
};

// Action chips pre-fill a sentence the command engine understands; the user finishes it.
const STARTERS: [string, string][] = [["Add expense", "Spent  on "], ["Add income", "Got  from "], ["Set budget", "Set  budget to "], ["New goal", "Save  for  by "]];

const SUGGESTIONS = [
  "How is my portfolio doing?",
  "Am I on track with my budget?",
  "What's my savings rate?",
  "Best performing investment?",
  "Analyze my debt situation",
  "How much should I invest monthly?",
];

export default function CopilotPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [muted, setMuted] = useState(false);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const onReply = useCallback((reply: string) => {
    setMessages((prev) => [...prev, { role: "copilot", text: reply }]);
  }, []);

  // Proactive greeting; falls back to the static hello if the server has none.
  useEffect(() => {
    let live = true;
    api.get("/copilot/greeting")
      .then((res) => live && setMessages([{ role: "copilot", text: res.data?.data?.response ?? res.data?.response ?? INITIAL_MESSAGE.text }]))
      .catch(() => live && setMessages([INITIAL_MESSAGE]));
    return () => { live = false; };
  }, []);

  const { onCommand, clarify } = useCommandMessages(setMessages);
  const { status, transcript, startListening, stopInteraction, submitTextQuery } = useSpeechController({ onReply, onCommand, muted });
  const busy = status === "listening" || status === "thinking";
  const active = status !== "idle";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  const ask = useCallback((q: string) => {
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    submitTextQuery(q);
  }, [submitTextQuery]);

  const send = () => {
    const q = text.trim();
    if (!q || busy) return;
    ask(q);
    setText("");
  };

  const fresh = messages.length <= 1;

  return (
    <div className="ft-cp-wrap">
      <div className="ft-bg-head">
        <div className="ft-tx-head">
          <h1 className="ft-greet">Copilot, <em>ask away.</em></h1>
          <p className="ft-tx-sub" role="status" aria-live="polite">
            <span className={`ft-cp-dot${active ? " is-on" : ""}`} aria-hidden /> {STATUS_LABEL[status]}
          </p>
        </div>
        <div className="ft-cp-tools">
          <button className="ft-iconbtn" onClick={() => setMuted((m) => !m)} aria-pressed={muted} aria-label={muted ? "Unmute voice replies" : "Mute voice replies"} title={muted ? "Unmute voice replies" : "Mute voice replies"}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button className="ft-iconbtn" onClick={() => setMessages([INITIAL_MESSAGE])} aria-label="Clear conversation" title="Clear conversation">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <section className="ft-card ft-cp-card" aria-label="Conversation">
        <div className="ft-cp-log" role="log" aria-live="polite">
          {messages.map((m, i) => m.flow
            ? <CopilotAction key={i} result={m.flow.result} onClarify={(f) => clarify(m.flow!, f)} />
            : <p key={i} className={`ft-cp-msg is-${m.role}`}>{m.text}</p>)}
          {status === "thinking" && <p className="ft-cp-msg is-copilot ft-cp-typing" aria-label="Copilot is thinking"><i /><i /><i /></p>}
          {status === "listening" && transcript && <p className="ft-cp-msg is-user is-live">{transcript}</p>}
          <div ref={endRef} />
        </div>

        {fresh && !busy && (
          <div className="ft-cp-sugg">
            {STARTERS.map(([label, tpl]) => <button key={label} className="ft-tx-chip" onClick={() => { setText(tpl); inputRef.current?.focus(); }}>+ {label}</button>)}
            {SUGGESTIONS.map((s) => <button key={s} className="ft-tx-chip" onClick={() => ask(s)}>{s}</button>)}
          </div>
        )}

        <form className="ft-cp-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label className="ft-tx-search">
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={busy}
              aria-label="Ask Copilot"
              placeholder={status === "listening" ? "Listening…" : status === "thinking" ? "Working on it…" : "Ask about your money"}
            />
          </label>
          {text.trim() ? (
            <button type="submit" className="ft-cp-go" aria-label="Send"><CornerDownLeft size={18} /></button>
          ) : active ? (
            <button type="button" className="ft-cp-go is-stop" onClick={stopInteraction} aria-label="Stop"><Square size={16} fill="currentColor" /></button>
          ) : (
            <button type="button" className="ft-cp-go" onClick={startListening} aria-label="Speak your question"><Mic size={18} /></button>
          )}
        </form>
      </section>
    </div>
  );
}
