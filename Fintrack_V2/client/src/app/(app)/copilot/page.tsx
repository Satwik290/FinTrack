"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Mic, Square, ArrowUp, Volume2, VolumeX, Trash2, Sparkles } from "lucide-react";
import { useSpeechController, type CopilotState } from "./useSpeechController";
import { ChatMessage } from "@/components/copilot/ChatMessage";
import { AdvisorBar, AttachMenu, useAdvisor } from "@/components/copilot/AdvisorBar";
import { CopilotHero } from "@/components/copilot/CopilotHero";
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

  const adv = useAdvisor();
  const { onCommand, clarify, onFile } = useCommandMessages(setMessages, adv);
  const { status, transcript, startListening, stopInteraction, submitTextQuery } = useSpeechController({ onReply, onCommand, muted });
  const busy = status === "listening" || status === "thinking";
  const active = status !== "idle";

  useEffect(() => {
    if (messages.length <= 1 && status === "idle") return; // the start screen stays at the top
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
      <section className="ft-card ft-cp-card ft-cpx" data-advisor={adv.advisor} aria-label="Copilot conversation">
        <header className="ft-cpx-top">
          <span className="ft-cpx-orb" aria-hidden><Sparkles size={16} /></span>
          <div>
            <h1>Copilot</h1>
            <p role="status" aria-live="polite"><span className={`ft-cp-dot${active ? " is-on" : ""}`} aria-hidden /> {STATUS_LABEL[status]}</p>
          </div>
          <div className="ft-cpx-tools">
            <button type="button" onClick={() => setMuted((m) => !m)} aria-pressed={muted} aria-label={muted ? "Unmute voice replies" : "Mute voice replies"} title={muted ? "Unmute voice replies" : "Mute voice replies"}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button type="button" onClick={() => setMessages([INITIAL_MESSAGE])} aria-label="Clear conversation" title="Clear conversation"><Trash2 size={16} /></button>
          </div>
        </header>
        <AdvisorBar {...adv} />
        <div className="ft-cp-log" role="log" aria-live="polite">
          {fresh && !busy ? (
            <CopilotHero advisor={adv.advisor} filing={adv.filing} insight={messages[0]?.text === INITIAL_MESSAGE.text ? undefined : messages[0]?.text} onPick={ask} />
          ) : (
            messages.map((m, i) => <ChatMessage key={i} m={m} cls="ft-cp-msg" onClarify={clarify} />)
          )}
          {status === "thinking" && <p className="ft-cp-msg is-copilot ft-cp-typing" aria-label="Copilot is thinking"><i /><i /><i /></p>}
          {status === "listening" && transcript && <p className="ft-cp-msg is-user is-live">{transcript}</p>}
          <div ref={endRef} />
        </div>

        <form className="ft-cp-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <AttachMenu onFile={onFile} disabled={busy} />
          <label className="ft-tx-search">
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={busy}
              aria-label="Ask Copilot"
              placeholder={status === "listening" ? "Listening…" : status === "thinking" ? "Working on it…" : "Ask or tell me, e.g. spent 450 on swiggy"}
            />
          </label>
          {text.trim() ? (
            <button type="submit" className="ft-cp-go" aria-label="Send"><ArrowUp size={18} /></button>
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
