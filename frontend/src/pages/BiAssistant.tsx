import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowUp,
  ChevronDown,
  Code2,
  MessageSquare,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { ApiError, api, queryKeys } from "../api/client";
import type { BiAskResponse } from "../api/types";
import ResultChart from "../components/ResultChart";
import {
  Card,
  EmptyState,
  ICON,
  KpiCard,
  KpiRow,
  Page,
  Spinner,
  Table,
  cellClass,
  fmtNum,
  fmtPct,
  numCell,
} from "../components/ui";

const EXAMPLES_SHOWN = 6;

type Message = {
  id: number;
  question: string;
  result?: BiAskResponse;
  error?: unknown;
};

export default function BiAssistant() {
  const { t } = useTranslation();
  const kpis = useQuery({ queryKey: queryKeys.kpis, queryFn: api.getKpis });
  const examples = useQuery({
    queryKey: queryKeys.biExamples,
    queryFn: api.getBiExamples,
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: (m: Message) => api.askBi(m.question),
    meta: { inlineError: true }, // shown in the conversation instead of a toast
    onSuccess: (result, m) =>
      setMessages((all) =>
        all.map((x) => (x.id === m.id ? { ...x, result } : x)),
      ),
    onError: (error, m) =>
      setMessages((all) =>
        all.map((x) => (x.id === m.id ? { ...x, error } : x)),
      ),
  });

  const send = (question: string) => {
    const q = question.trim();
    if (!q || ask.isPending) return;
    const m: Message = { id: Date.now(), question: q };
    setMessages((all) => [...all, m]);
    setInput("");
    ask.mutate(m);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  // Deep link: /bi?q=... asks the question on load
  const [params, setParams] = useSearchParams();
  const deepLinkHandled = useRef(false);
  useEffect(() => {
    const q = params.get("q");
    if (q && !deepLinkHandled.current) {
      deepLinkHandled.current = true;
      send(q);
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const k = kpis.data;
  const [showAllExamples, setShowAllExamples] = useState(false);

  return (
    <Page fill>
      {/* KPI strip */}
      <KpiRow>
        <KpiCard
          label={t("bi.totalCalls")}
          value={k ? fmtNum(k.totalCalls) : undefined}
          trend={k?.trend?.totalCalls}
          variant="blue"
        />
        <KpiCard
          label={t("bi.sales")}
          value={k ? fmtNum(k.sales) : undefined}
          trend={k?.trend?.sales}
          variant="indigo"
        />
        <KpiCard
          label={t("bi.conversion")}
          value={k ? fmtPct(k.conversionRate, 2) : undefined}
          trend={k?.trend?.conversionRate}
          variant="blue"
        />
        <KpiCard
          label={t("bi.appCalls")}
          value={k ? fmtNum(k.appCalls) : undefined}
          trend={k?.trend?.appCalls}
          variant="indigo"
        />
      </KpiRow>
      {kpis.error && (
        <p
          className="-mt-2 rounded-8 bg-status-danger-bg px-3 py-2 text-xs text-status-danger"
          role="alert"
        >
          {t("bi.kpiError", {
            message: kpis.error instanceof Error ? kpis.error.message : "",
          })}
        </p>
      )}

      {/* Chat: the conversation scrolls inside the card */}
      <Card title={t("bi.title")} fill className="min-h-[420px]">
        <div className="relative min-h-[160px] flex-1">
          <div className="absolute inset-0 flex flex-col gap-4 overflow-y-auto pr-1">
            {messages.length === 0 && <EmptyState icon={MessageSquare}>{t("bi.empty")}</EmptyState>}
            {messages.map((m) => (
              <div key={m.id} className="flex flex-col gap-2">
                <p className="max-w-[80%] self-end rounded-12 bg-ink px-3 py-2 text-label text-on-ink">{m.question}</p>
                {m.result ? <Answer result={m.result} /> : m.error ? <AskError error={m.error} /> : <Spinner label={t("bi.thinking")} />}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        </div>

        {examples.data && examples.data.length > 0 && (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {(showAllExamples ? examples.data : examples.data.slice(0, EXAMPLES_SHOWN)).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                disabled={ask.isPending}
                title={q}
                className="h-7 max-w-full truncate rounded-80 border-hair border-line bg-field px-3 text-xs transition-colors hover:bg-ink-4 disabled:opacity-40"
              >
                {q}
              </button>
            ))}
            {examples.data.length > EXAMPLES_SHOWN && (
              <button type="button" className="h-7 rounded-80 px-2 text-xs text-ink-40 hover:text-ink" onClick={() => setShowAllExamples((v) => !v)}>
                {showAllExamples ? t("bi.fewerExamples") : `${t("bi.moreExamples")} (${examples.data.length - EXAMPLES_SHOWN})`}
              </button>
            )}
          </div>
        )}

        <form
          className="flex items-center gap-2 rounded-12 border-hair border-line bg-field p-1 pl-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            className="flex-1 bg-transparent text-label outline-none placeholder:text-ink-20"
            placeholder={t("bi.placeholder")}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label={t("bi.question")}
          />
          <button type="submit" className="btn-primary w-8 px-0" disabled={!input.trim() || ask.isPending} aria-label={t("bi.send")}>
            <ArrowUp size={ICON.sm} strokeWidth={ICON.stroke} />
          </button>
        </form>
      </Card>
    </Page>
  );
}

function Answer({ result }: { result: BiAskResponse }) {
  const { t } = useTranslation();
  const [showSql, setShowSql] = useState(false);
  const hasRows = result.rows.length > 0;

  return (
    <div className="flex max-w-full flex-col gap-3 rounded-12 bg-bg-2 p-4 [&_th]:bg-transparent">
      <p className="text-sm">{result.summary}</p>
      {hasRows && <ResultChart result={result} />}
      {hasRows && (
        <Table
          head={result.columns.map((c, j) => ({
            label: c.replace(/_pct$/, ' (%)').replace(/_/g, ' '),
            num: typeof result.rows[0]?.[j] === "number",
          }))}
        >
          {result.rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td
                  key={j}
                  className={typeof v === "number" ? numCell : cellClass}
                >
                  {v === null ? "–" : typeof v === "number" ? (/year/i.test(result.columns[j]) ? v : fmtNum(v)) : v}
                </td>
              ))}
            </tr>
          ))}
        </Table>
      )}
      <div>
        <button
          type="button"
          onClick={() => setShowSql((s) => !s)}
          className="btn-ghost h-6 px-2 text-xs text-ink-40"
          aria-expanded={showSql}
        >
          <Code2 size={ICON.sm} strokeWidth={ICON.stroke} />
          {showSql ? t("bi.hideSql") : t("bi.showSql")}
          <ChevronDown
            size={ICON.sm}
            strokeWidth={ICON.stroke}
            className={`transition-transform ${showSql ? "rotate-180" : ""}`}
          />
        </button>
        {showSql && (
          <pre className="mt-2 overflow-x-auto rounded-12 bg-ink-4 p-3 font-mono text-xs leading-5 text-ink-80">
            <code>{result.sql}</code>
          </pre>
        )}
      </div>
    </div>
  );
}

/** Error from /bi/ask: the API message, plus the generated SQL when the query was the problem. */
function AskError({ error }: { error: unknown }) {
  const { t } = useTranslation();
  const [showSql, setShowSql] = useState(false);
  const sql = error instanceof ApiError ? error.sql : undefined;
  return (
    <div
      className="flex flex-col gap-2 rounded-12 bg-status-danger-bg p-4 text-xs text-status-danger"
      role="alert"
    >
      <p>{error instanceof Error ? error.message : t("app.unexpectedError")}</p>
      {sql && (
        <div>
          <button
            type="button"
            className="underline"
            onClick={() => setShowSql((v) => !v)}
            aria-expanded={showSql}
          >
            {showSql ? t("bi.hideSql") : t("bi.showGeneratedSql")}
          </button>
          {showSql && (
            <pre className="mt-2 overflow-x-auto rounded-12 bg-frame p-3 font-mono text-xs leading-5 text-ink-80">
              {sql}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
