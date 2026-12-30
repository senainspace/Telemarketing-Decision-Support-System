import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Eye,
  Phone,
  Smartphone,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api, queryKeys } from "../api/client";
import type {
  CallOutcome,
  CallResponse,
  Channel,
  LeadDetail,
  ScoreFactor,
} from "../api/types";
import { useUser } from "../auth/AuthContext";
import { toast } from "../toast";
import {
  ErrorNote,
  ICON,
  PanelTitle,
  ScoreBar,
  Skeleton,
  StatusLabel,
  fmtDateTime,
  fmtName,
  fmtPct,
} from "./ui";

const OUTCOMES: CallOutcome[] = [
  "subscribed",
  "not_interested",
  "no_answer",
  "call_back",
];
const CHANNELS: Channel[] = ["cellular", "telephone"];

/** Customer card loaded by id (side panel, read-only lists). */
export default function CustomerCard({
  leadId,
  readOnly = false,
  twoColumn = false,
}: {
  leadId: number;
  readOnly?: boolean;
  twoColumn?: boolean; // side panel wider than PANEL_TWO_COLUMNS
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.lead(leadId),
    queryFn: () => api.getLead(leadId),
  });

  if (isLoading)
    return (
      <div className="flex flex-col gap-3 pr-8">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-3 w-44" />
        <Skeleton className="h-24 w-full rounded-12" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  if (error) return <ErrorNote error={error} />;
  if (!data) return null;
  return <LeadCard lead={data} readOnly={readOnly} twoColumn={twoColumn} />;
}

export function LeadStatusLabel({
  status,
  decision,
}: {
  status: LeadDetail["status"];
  decision: "call" | "skip";
}) {
  const { t } = useTranslation();
  if (status === "called")
    return <StatusLabel tone="info">{t("status.called")}</StatusLabel>;
  if (status === "callback")
    return <StatusLabel tone="warning">{t("status.callback")}</StatusLabel>;
  if (status === "in_progress")
    return <StatusLabel tone="warning">{t("status.inProgress")}</StatusLabel>;
  if (status === "skipped")
    return <StatusLabel tone="neutral">{t("status.skipped")}</StatusLabel>;
  return (
    <StatusLabel tone={decision === "call" ? "success" : "neutral"}>
      {decision === "call" ? t("status.call") : t("status.skip")}
    </StatusLabel>
  );
}

/**
 * The customer card. In the side panel it is one narrow column; with wide = true (the agent's workspace)
 * it uses three columns: score and profile · factors and history · outcome form.
 */
export function LeadCard({
  lead,
  readOnly = false,
  wide = false,
  twoColumn = false,
  onSaved,
  onSkip,
  skipping = false,
}: {
  lead: LeadDetail;
  readOnly?: boolean;
  wide?: boolean;
  twoColumn?: boolean; // side panel: score and channel on the left, factors on the right
  onSaved?: (result: CallResponse) => void;
  onSkip?: () => void;
  skipping?: boolean;
}) {
  const { t } = useTranslation();
  const callIt = lead.decision === "call";
  const maxEffect = Math.max(
    ...lead.factors.map((f) => Math.abs(f.contribution)),
    0.01,
  );
  const [allHistory, setAllHistory] = useState(false);
  const HISTORY_SHOWN = 3;
  const yesNo = (v: boolean | null) =>
    v === null ? t("common.unknown") : v ? t("common.yes") : t("common.no");

  const header = (
    <div
      className={`flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 ${wide ? "" : "pr-8"}`}
    >
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 className="text-sm font-semibold">
          {t("card.lead", { id: lead.leadId })}
        </h2>
        <p className="text-xs text-ink-40">
          {t("card.subtitle", {
            age: lead.profile.age,
            job: fmtName(lead.profile.job).toLowerCase(),
            marital: lead.profile.marital,
          })}
        </p>
      </div>
      {/* no next attempt for a finished lead; callbacks can take more calls than the no-answer limit */}
      {lead.maxAttempts !== undefined && lead.attemptCount !== undefined && lead.attemptCount < lead.maxAttempts && lead.status !== "called" && lead.status !== "skipped" && (
        <span className="rounded-80 bg-ink-4 px-2 py-0.5 text-xs tabular-nums text-ink-80">
          {t("queue.attempt", {
            n: lead.attemptCount + 1,
            max: lead.maxAttempts,
          })}
        </span>
      )}
    </div>
  );

  const score = (
    <div
      className={`flex flex-col gap-1.5 rounded-12 p-3 ${callIt ? "bg-accent-blue" : "bg-bg-2"}`}
    >
      <p className="text-xs text-ink-80">{t("card.probability")}</p>
      <div className="flex items-center justify-between">
        <p className="text-kpi font-semibold tabular-nums">
          {fmtPct(lead.score)}
        </p>
        <LeadStatusLabel status={lead.status} decision={lead.decision} />
      </div>
      <ScoreBar score={lead.score} threshold={lead.threshold} />
      <p className="text-xs text-ink-40">
        {t("card.threshold", { threshold: fmtPct(lead.threshold) })}
      </p>
    </div>
  );

  const alerts = (
    <>
      {lead.status === "callback" && lead.callbackAt && (
        <div className="flex gap-2 rounded-8 bg-status-warning-bg px-3 py-2 text-xs">
          <CalendarClock
            size={ICON.sm}
            strokeWidth={ICON.stroke}
            className="shrink-0 text-status-warning"
          />
          <div>
            <p className="font-semibold">
              {t("card.callbackAt", { time: fmtDateTime(lead.callbackAt) })}
            </p>
            {lead.lastNote && (
              <p className="mt-1 text-ink-80">“{lead.lastNote}”</p>
            )}
          </div>
        </div>
      )}
      {lead.stopRule.triggered && (
        <div
          className="flex gap-2 rounded-8 bg-status-danger-bg px-3 py-2 text-xs text-status-danger"
          role="alert"
        >
          <AlertTriangle
            size={ICON.sm}
            strokeWidth={ICON.stroke}
            className="shrink-0"
          />
          <div>
            <p className="font-semibold">{t("card.stopTitle")}</p>
            <p className="mt-1">
              {t("card.stopMessage", {
                count: lead.stopRule.contacts,
                limit: lead.stopRule.limit,
              })}
            </p>
          </div>
        </div>
      )}
    </>
  );

  const channels = (
    <section>
      <PanelTitle>{t("card.recommendedChannel")}</PanelTitle>
      {CHANNELS.map((ch) => {
        const best = ch === lead.recommendedChannel;
        const Icon = ch === "cellular" ? Smartphone : Phone;
        return (
          <div key={ch} className="flex h-8 items-center gap-2 px-0.5">
            <span
              className={`flex size-6 items-center justify-center rounded-8 ${best ? "bg-accent-indigo" : "bg-ink-4 text-ink-40"}`}
            >
              <Icon size={ICON.sm} strokeWidth={ICON.stroke} />
            </span>
            <span className={`flex-1 text-label ${best ? "" : "text-ink-40"}`}>
              {t(`common.${ch}`)}
            </span>
            <span
              className={`text-label tabular-nums ${best ? "font-semibold" : "text-ink-40"}`}
            >
              {lead.channelScores[ch] !== undefined
                ? fmtPct(lead.channelScores[ch])
                : "–"}
            </span>
          </div>
        );
      })}
    </section>
  );

  const factors = (
    <section>
      <PanelTitle>{t("card.factorsTitle")}</PanelTitle>
      <ul className="flex flex-col">
        {lead.factors.map((f) => (
          <FactorRow key={f.feature} factor={f} max={maxEffect} />
        ))}
      </ul>
      <p className="pt-1 text-xs text-ink-40">{t("card.factorsNote")}</p>
    </section>
  );

  const profile = (
    <section>
      <PanelTitle>{t("card.profile")}</PanelTitle>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <Info label={t("card.education")} value={fmtName(lead.profile.education)} />
        <Info label={t("card.ageGroup")} value={lead.profile.ageGroup} />
        <Info
          label={t("card.callsThisCampaign")}
          value={String(lead.campaign.campaignContacts + (lead.attemptCount ?? 0))}
        />
        <Info
          label={t("card.previousCampaign")}
          value={t(`card.poutcome.${lead.campaign.previousOutcome}`)}
        />
        <Info
          label={t("card.housingLoan")}
          value={yesNo(lead.profile.hasHousingLoan)}
        />
        <Info
          label={t("card.personalLoan")}
          value={yesNo(lead.profile.hasPersonalLoan)}
        />
      </dl>
    </section>
  );

  const history =
    lead.history && lead.history.length > 0 ? (
      <section>
        <PanelTitle
          right={
            lead.history.length > HISTORY_SHOWN && (
              <button
                type="button"
                className="rounded-4 text-xs text-accent hover:underline"
                onClick={() => setAllHistory((v) => !v)}
              >
                {allHistory
                  ? t("card.showLess")
                  : t("card.showAll", { count: lead.history.length })}
              </button>
            )
          }
        >
          {t("card.history")}
        </PanelTitle>
        <ul className="flex flex-col gap-1 text-xs">
          {(allHistory
            ? lead.history
            : lead.history.slice(0, HISTORY_SHOWN)
          ).map((c) => (
            <li
              key={c.callId}
              className="flex flex-col gap-0.5 rounded-8 bg-bg-2 px-2.5 py-1.5"
            >
              <span className="flex justify-between gap-2">
                <span>{t(`card.outcomes.${c.outcome}`)}</span>
                <span className="text-ink-40">{fmtDateTime(c.callTime)}</span>
              </span>
              <span className="text-ink-40">
                {c.agentName} · {t(`common.${c.channel}`)}
                {c.callbackAt
                  ? ` · ${t("card.callbackAt", { time: fmtDateTime(c.callbackAt) })}`
                  : ""}
              </span>
              {c.note && <span className="text-ink-80">“{c.note}”</span>}
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  const action = readOnly ? (
    <div className="flex items-center gap-2 rounded-8 bg-bg-2 px-3 py-2 text-xs text-ink-40">
      <Eye size={ICON.sm} strokeWidth={ICON.stroke} /> {t("card.readOnly")}
    </div>
  ) : (
    <OutcomeForm
      lead={lead}
      onSaved={onSaved}
      shortcuts={wide}
      extra={
        onSkip && (
          <button
            type="button"
            className="btn-outline text-ink-80"
            onClick={onSkip}
            disabled={skipping}
            title={t("queue.skipHint")}
          >
            <Undo2 size={ICON.sm} strokeWidth={ICON.stroke} />{" "}
            {t("queue.skipForNow")}
          </button>
        )
      }
    />
  );

  if (!wide && twoColumn)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex min-w-0 flex-col gap-3">
            {score}
            {alerts}
            {channels}
            {profile}
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            {factors}
            {history}
          </div>
        </div>
        {action}
      </div>
    );

  if (!wide)
    return (
      <div className="flex flex-col gap-3">
        {header}
        {score}
        {alerts}
        {channels}
        {factors}
        {profile}
        {history}
        {action}
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      {header}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          {score}
          {alerts}
          {channels}
          {profile}
        </div>
        <div className="flex flex-col gap-3 lg:border-x lg:border-line lg:px-5">
          {factors}
          {history}
        </div>
        <div className="flex flex-col gap-3">{action}</div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-ink-40">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function FactorRow({ factor, max }: { factor: ScoreFactor; max: number }) {
  const { t } = useTranslation();
  const up = factor.contribution > 0;
  const label = t(`features.${factor.group}`, {
    value: factor.value && fmtName(factor.value),
    defaultValue: factor.value ? factor.label.replace(factor.value, fmtName(factor.value)) : factor.label,
  });
  const width = `${Math.max((Math.abs(factor.contribution) / max) * 100, 4)}%`;
  return (
    <li className="grid h-7 grid-cols-[minmax(0,1fr)_56px_44px] items-center gap-2">
      <span className="truncate text-label" title={label}>
        {label}
      </span>
      <span className="h-1.5 w-full rounded-80 bg-ink-4" aria-hidden>
        <span
          className={`block h-full rounded-80 ${up ? "bg-status-success" : "bg-status-danger"}`}
          style={{ width }}
        />
      </span>
      <span
        className={`text-right text-xs tabular-nums ${up ? "text-status-success" : "text-status-danger"}`}
      >
        {up ? "+" : "−"}
        {Math.abs(factor.contribution).toFixed(2)}
      </span>
    </li>
  );
}

/** Local date-time in the format a datetime-local input expects (yyyy-mm-ddThh:mm). */
function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Default callback suggestion: tomorrow at 10:00. */
function defaultCallbackValue() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return toLocalInput(d);
}

/** True while the user is typing, so single-key shortcuts stay out of the way. */
export function isTyping(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null;
  return (
    !!el &&
    (el.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))
  );
}

function OutcomeForm({
  lead,
  onSaved,
  extra,
  shortcuts = false,
}: {
  lead: LeadDetail;
  onSaved?: (result: CallResponse) => void;
  extra?: ReactNode;
  shortcuts?: boolean; // 1-4 pick an outcome, Enter saves
}) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const user = useUser();
  const [channel, setChannel] = useState<Channel>(lead.recommendedChannel);
  const [outcome, setOutcome] = useState<CallOutcome | null>(null);
  const [callbackAt, setCallbackAt] = useState(defaultCallbackValue);
  const [note, setNote] = useState("");

  useEffect(() => {
    setChannel(lead.recommendedChannel);
    setOutcome(null);
    setNote("");
    setCallbackAt(defaultCallbackValue());
  }, [lead.leadId, lead.recommendedChannel]);

  const needsTime = outcome === "call_back";
  const save = useMutation({
    mutationFn: () =>
      api.postCall({
        leadId: lead.leadId,
        agentId: user.id,
        channel,
        outcome: outcome!,
        callbackAt: needsTime ? new Date(callbackAt).toISOString() : null,
        note: note || null,
      }),
    onSuccess: (result) => {
      // refreshes the lists, this card, callbacks and the agent's summary
      qc.invalidateQueries({ queryKey: ["calls"] });
      toast.success(t("card.saved"));
      onSaved?.(result);
    },
  });

  const formRef = useRef<HTMLFormElement>(null);
  const canSave = !!outcome && (!needsTime || !!callbackAt) && !save.isPending;
  useEffect(() => {
    if (!shortcuts) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      const i = ["1", "2", "3", "4"].indexOf(e.key);
      if (i >= 0) {
        e.preventDefault();
        setOutcome(OUTCOMES[i]);
      } else if (
        e.key === "Enter" &&
        canSave &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcuts, canSave]);

  if (lead.status === "called" || lead.status === "skipped") {
    return (
      <div className="flex items-center gap-2 rounded-8 bg-status-info-bg px-3 py-2 text-xs text-status-info">
        <CheckCircle2 size={ICON.sm} strokeWidth={ICON.stroke} />{" "}
        {t("card.alreadyCalled")}
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-2.5 rounded-12 bg-bg-2 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (outcome && (!needsTime || callbackAt)) save.mutate();
      }}
    >
      <p className="text-label font-semibold">{t("card.outcome")}</p>

      <fieldset className="flex gap-1 rounded-8 bg-ink-4 p-0.5">
        <legend className="sr-only">{t("filters.channel")}</legend>
        {CHANNELS.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setChannel(ch)}
            className={`h-7 flex-1 rounded-8 text-xs transition-colors ${channel === ch ? "bg-surface font-semibold text-ink shadow-sm" : "text-ink-40 hover:text-ink"}`}
          >
            {t(`common.${ch}`)}
          </button>
        ))}
      </fieldset>

      <fieldset className="grid grid-cols-2 gap-1">
        <legend className="sr-only">{t("card.outcome")}</legend>
        {OUTCOMES.map((o, i) => (
          <label
            key={o}
            className={`flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-8 border-hair px-2 text-label transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
              outcome === o
                ? "border-ink bg-ink text-on-ink"
                : "border-line bg-surface hover:bg-ink-4"
            }`}
          >
            <input
              type="radio"
              name="outcome"
              value={o}
              className="sr-only"
              checked={outcome === o}
              onChange={() => setOutcome(o)}
            />
            {/* shortcut hint next to the label, so it never covers the text */}
            {shortcuts && <kbd className="kbd shrink-0">{i + 1}</kbd>}
            <span className="truncate">{t(`card.outcomes.${o}`)}</span>
          </label>
        ))}
      </fieldset>

      {needsTime && (
        <label className="flex flex-col gap-1 text-xs text-ink-40">
          {t("card.callbackTime")}
          <input
            type="datetime-local"
            required
            value={callbackAt}
            min={toLocalInput(new Date())}
            onChange={(e) => setCallbackAt(e.target.value)}
            className="input text-xs"
          />
        </label>
      )}

      <label className="flex flex-col gap-1 text-xs text-ink-40">
        {t("card.note")}
        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("card.notePlaceholder")}
          className="input h-auto resize-none py-1.5 text-xs"
        />
      </label>

      <button type="submit" className="btn-primary h-9" disabled={!canSave}>
        {save.isPending ? t("card.saving") : t("card.save")}
        {shortcuts && <kbd className="kbd">Enter</kbd>}
      </button>
      {extra}
    </form>
  );
}
