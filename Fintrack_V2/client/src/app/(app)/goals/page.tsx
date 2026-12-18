"use client";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useForm } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useDashboardStore } from "@/hooks/useDashboard";
import { formatMoney } from "@/lib/format";
import { Card } from "@/components/dashboard/Card";
import { Sheet } from "@/components/ui/Sheet";

interface Goal {
  id: string;
  title: string;
  target: number;
  current: number;
  deadline: string;
  icon: string;
  color: string;
}

type SortKey = "deadline" | "progress" | "name" | "target";
type FilterKey = "all" | "on-track" | "at-risk" | "completed";
type Status = "done" | "overdue" | "soon" | "ok";

const COLORS = ["#3A5BFF", "#ec4899", "#10b981", "#f59e0b", "#5B7BFF", "#ef4444", "#0ea5e9", "#14b8a6"];
const COLOR_NAMES = ["Blue", "Pink", "Green", "Amber", "Periwinkle", "Red", "Sky", "Teal"];
const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "on-track", label: "On track" },
  { key: "at-risk", label: "At risk" },
  { key: "completed", label: "Reached" },
];
const DAY = 86_400_000;

const daysLeft = (deadline: string, now: number) => Math.ceil((new Date(deadline).getTime() - now) / DAY);

function statusOf(g: Goal, now: number): Status {
  if (g.current >= g.target) return "done";
  const d = daysLeft(g.deadline, now);
  return d <= 0 ? "overdue" : d <= 30 ? "soon" : "ok";
}

export default function GoalsPage() {
  const qc = useQueryClient();
  const masked = useDashboardStore((s) => s.isMasked);
  const money = (n: number) => formatMoney(n, { masked });
  const [now] = useState(() => Date.now());

  const [sheet, setSheet] = useState<"create" | { edit: Goal } | { save: Goal } | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("deadline");
  const [filterKey, setFilterKey] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const { data: goals = [], isLoading, isError, refetch } = useQuery<Goal[]>({
    queryKey: ["goals"],
    queryFn: async () => {
      const res = await api.get("/goals");
      return Array.isArray(res.data) ? res.data : (res.data.data ?? []);
    },
  });

  const done = () => { qc.invalidateQueries({ queryKey: ["goals"] }); setSheet(null); };
  const create = useMutation({ mutationFn: async (dto: unknown) => (await api.post("/goals", dto)).data, onSuccess: done });
  const update = useMutation({ mutationFn: async ({ id, dto }: { id: string; dto: unknown }) => (await api.patch(`/goals/${id}`, dto)).data, onSuccess: done });
  const progress = useMutation({ mutationFn: async ({ id, amount }: { id: string; amount: number }) => (await api.patch(`/goals/${id}/progress`, { amount })).data, onSuccess: done });
  const remove = useMutation({ mutationFn: async (id: string) => (await api.delete(`/goals/${id}`)).data, onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }) });

  const t = useMemo(() => ({
    target: goals.reduce((s, g) => s + g.target, 0),
    saved: goals.reduce((s, g) => s + Math.min(g.current, g.target), 0),
    reached: goals.filter((g) => g.current >= g.target).length,
  }), [goals]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = goals.filter((g) => {
      if (q && !g.title.toLowerCase().includes(q)) return false;
      const s = statusOf(g, now);
      return filterKey === "all" || (filterKey === "completed" ? s === "done" : filterKey === "on-track" ? s === "ok" : s === "soon" || s === "overdue");
    });
    const by: Record<SortKey, (a: Goal, b: Goal) => number> = {
      deadline: (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
      progress: (a, b) => b.current / b.target - a.current / a.target,
      name: (a, b) => a.title.localeCompare(b.title),
      target: (a, b) => b.target - a.target,
    };
    return list.sort(by[sortKey]);
  }, [goals, query, filterKey, sortKey, now]);

  return (
    <div className="ft-bg-wrap">
      <div className="ft-bg-head">
        <div className="ft-tx-head">
          <h1 className="ft-greet">
            {goals.length === 0 ? <>What are you <em>saving for?</em></> : <>Goals, <em>one step closer.</em></>}
          </h1>
          {goals.length > 0 && (
            <p className="ft-tx-sub">
              {money(t.saved)} saved of {money(t.target)} across {goals.length} {goals.length === 1 ? "goal" : "goals"}. {t.reached} reached.
            </p>
          )}
        </div>
        <button className="ft-tx-btn is-primary" onClick={() => setSheet("create")}><Plus size={16} /> New goal</button>
      </div>

      {goals.length > 0 && (
        <div className="ft-gl-tools">
          <label className="ft-tx-search ft-gl-search">
            <Search size={16} aria-hidden />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search goals" aria-label="Search goals" />
          </label>
          <select className="ft-gl-sort" value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} aria-label="Sort goals">
            <option value="deadline">Soonest first</option>
            <option value="progress">Most progress</option>
            <option value="target">Biggest target</option>
            <option value="name">A to Z</option>
          </select>
          <div className="ft-tx-chips">
            {FILTERS.map((f) => (
              <button key={f.key} className={`ft-tx-chip${filterKey === f.key ? " is-on" : ""}`} aria-pressed={filterKey === f.key} onClick={() => setFilterKey(f.key)}>{f.label}</button>
            ))}
          </div>
        </div>
      )}

      {isLoading && (
        <Card className="ft-tx-card" style={{ padding: 18 }}>
          <div aria-busy="true" aria-label="Loading goals" style={{ display: "grid", gap: 14 }}>
            {[0, 1, 2].map((i) => <div key={i} className="ft-tx-skel" style={{ height: 72 }} />)}
          </div>
        </Card>
      )}
      {isError && (
        <Card className="ft-bg-empty" style={{ padding: 28 }}>
          <p>Goals didn’t load. Check that the server is running, then try again.</p>
          <button className="ft-tx-btn" onClick={() => refetch()}>Try again</button>
        </Card>
      )}
      {!isLoading && !isError && goals.length === 0 && (
        <Card className="ft-bg-empty" style={{ padding: 28 }}>
          <p>No goals yet. A trip, an emergency fund, a laptop: name it, set a date and watch it fill.</p>
          <button className="ft-tx-btn is-primary" onClick={() => setSheet("create")}><Plus size={16} /> Add your first goal</button>
        </Card>
      )}
      {goals.length > 0 && shown.length === 0 && (
        <Card className="ft-bg-empty" style={{ padding: 28 }}><p>No goals match that filter.</p></Card>
      )}

      {shown.length > 0 && (
        <Card className="ft-tx-card">
          <ul className="ft-bg-list">
            {shown.map((g) => {
              const s = statusOf(g, now);
              const pct = g.target > 0 ? (g.current / g.target) * 100 : 0;
              const d = daysLeft(g.deadline, now);
              const perMonth = Math.ceil((g.target - g.current) / Math.max(d / 30.4, 1));
              const note =
                s === "done" ? "Reached" :
                s === "overdue" ? `Deadline passed · ${money(g.target - g.current)} to go` :
                `${d} ${d === 1 ? "day" : "days"} left · about ${money(perMonth)} a month to finish on time`;
              return (
                <li key={g.id} className="ft-bg-row">
                  <div className="ft-bg-top">
                    <span className="ft-bg-name"><i className="ft-bg-dot" style={{ background: g.color }} aria-hidden />{g.title}</span>
                    <span className="ft-bg-amt"><b>{money(g.current)}</b> / {money(g.target)}</span>
                  </div>
                  <div className="ft-bg-track" role="progressbar" aria-label={g.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(pct, 100))}>
                    <div className="ft-bg-fill ft-gl-fill" style={{ width: `${Math.min(pct, 100)}%`, background: s === "overdue" ? "var(--danger)" : g.color }} />
                  </div>
                  <p className={`ft-bg-note${s === "overdue" ? " is-over" : s === "soon" ? " is-ahead" : ""}`}>{note}</p>
                  <div className="ft-gl-actions">
                    {s !== "done" && <button className="ft-tx-btn" onClick={() => setSheet({ save: g })}>Add savings</button>}
                    <button className="ft-tx-btn" onClick={() => setSheet({ edit: g })}>Edit</button>
                    {confirmId === g.id ? (
                      <>
                        <button className="ft-tx-btn is-danger" disabled={remove.isPending} onClick={() => { remove.mutate(g.id); setConfirmId(null); }}>Delete goal</button>
                        <button className="ft-tx-btn" onClick={() => setConfirmId(null)}>Keep</button>
                      </>
                    ) : (
                      <button className="ft-tx-btn" onClick={() => setConfirmId(g.id)} aria-label={`Delete ${g.title}`}>Delete</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {sheet === "create" && (
        <Sheet title="New goal" onClose={() => setSheet(null)}>
          <GoalForm submitLabel="Create goal" pending={create.isPending} onSubmit={(v) => create.mutate({ ...v, icon: "🎯" })} onCancel={() => setSheet(null)} />
        </Sheet>
      )}
      {sheet && typeof sheet === "object" && "edit" in sheet && (
        <Sheet title="Edit goal" onClose={() => setSheet(null)}>
          <GoalForm
            initial={sheet.edit}
            submitLabel="Save changes"
            pending={update.isPending}
            onSubmit={(v) => update.mutate({ id: sheet.edit.id, dto: v })}
            onCancel={() => setSheet(null)}
          />
        </Sheet>
      )}
      {sheet && typeof sheet === "object" && "save" in sheet && (
        <Sheet title={`Saved for ${sheet.save.title}`} onClose={() => setSheet(null)}>
          <SaveForm goal={sheet.save} money={money} pending={progress.isPending} onSubmit={(amount) => progress.mutate({ id: sheet.save.id, amount })} onCancel={() => setSheet(null)} />
        </Sheet>
      )}
    </div>
  );
}

type GoalValues = { title: string; target: number; deadline: string; color: string };

function GoalForm({ initial, submitLabel, pending, onSubmit, onCancel }: {
  initial?: Goal; submitLabel: string; pending: boolean; onSubmit: (v: GoalValues) => void; onCancel: () => void;
}) {
  const [color, setColor] = useState(initial?.color ?? COLORS[0]);
  const { register, handleSubmit, formState: { errors } } = useForm<{ title: string; target: string; deadline: string }>({
    defaultValues: {
      title: initial?.title ?? "",
      target: initial ? String(initial.target) : "",
      deadline: initial?.deadline.split("T")[0] ?? "",
    },
  });
  const submit = handleSubmit((v) =>
    onSubmit({ title: v.title.trim(), target: Number(v.target), deadline: new Date(v.deadline).toISOString(), color }),
  );

  return (
    <form onSubmit={submit} noValidate style={{ display: "grid", gap: 14 }}>
      <div className="ft-tx-field">
        <label htmlFor="gl-title">Name</label>
        <input id="gl-title" autoFocus placeholder="Emergency fund" aria-invalid={!!errors.title} {...register("title", { required: "Give the goal a name" })} />
        {errors.title && <p role="alert">{errors.title.message}</p>}
      </div>
      <div className="ft-tx-field">
        <label htmlFor="gl-target">Target amount</label>
        <input id="gl-target" type="number" inputMode="numeric" min="1" placeholder="100000" aria-invalid={!!errors.target} {...register("target", { required: "Enter a target above zero", validate: (v) => Number(v) > 0 || "Enter a target above zero" })} />
        {errors.target && <p role="alert">{errors.target.message}</p>}
      </div>
      <div className="ft-tx-field">
        <label htmlFor="gl-deadline">Deadline</label>
        <input id="gl-deadline" type="date" aria-invalid={!!errors.deadline} {...register("deadline", { required: "Pick a date" })} />
        {errors.deadline && <p role="alert">{errors.deadline.message}</p>}
      </div>
      <div className="ft-tx-field">
        <span id="gl-color-l" style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)" }}>Colour</span>
        <div className="ft-gl-swatches" role="radiogroup" aria-labelledby="gl-color-l">
          {COLORS.map((c, i) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={COLOR_NAMES[i]} className="ft-gl-swatch" style={{ background: c }} onClick={() => setColor(c)} />
          ))}
        </div>
      </div>
      <div className="ft-tx-actions">
        <button type="submit" className="ft-tx-btn is-primary" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
        <button type="button" className="ft-tx-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function SaveForm({ goal, money, pending, onSubmit, onCancel }: {
  goal: Goal; money: (n: number) => string; pending: boolean; onSubmit: (amount: number) => void; onCancel: () => void;
}) {
  const [amount, setAmount] = useState(goal.current);
  const pct = goal.target > 0 ? Math.min((amount / goal.target) * 100, 100) : 0;
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(amount); }} style={{ display: "grid", gap: 14 }}>
      <div className="ft-tx-field">
        <label htmlFor="gl-amount">Total saved so far</label>
        <input id="gl-amount" type="number" inputMode="numeric" min="0" autoFocus value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))} />
      </div>
      <div className="ft-bg-track" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <div className="ft-bg-fill ft-gl-fill" style={{ width: `${pct}%`, background: goal.color }} />
      </div>
      <p className="ft-bg-note">{money(amount)} of {money(goal.target)} · {Math.round(pct)}%</p>
      <div className="ft-tx-chips">
        {[25, 50, 75, 100].map((p) => (
          <button key={p} type="button" className="ft-tx-chip" onClick={() => setAmount(Math.round((goal.target * p) / 100))}>{p}%</button>
        ))}
      </div>
      <div className="ft-tx-actions">
        <button type="submit" className="ft-tx-btn is-primary" disabled={pending}>{pending ? "Saving…" : "Save progress"}</button>
        <button type="button" className="ft-tx-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
