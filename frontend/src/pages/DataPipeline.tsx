import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, queryKeys } from '../api/client';
import type { EtlRun } from '../api/types';
import { toast } from '../toast';
import { Card, EmptyRow, ICON, Page, StatusLabel, Table, TableSkeleton, cellClass, fmtDateTime, fmtNum, numCell, rowClass, Skeleton, QueryError } from '../components/ui';

const LINE_DELAY_MS = 220; // reveal log lines one by one

export default function DataPipeline() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const quality = useQuery({ queryKey: queryKeys.quality, queryFn: api.getQuality });
  const runs = useQuery({ queryKey: queryKeys.etlRuns, queryFn: api.getEtlRuns });
  const settings = useQuery({ queryKey: queryKeys.settings, queryFn: api.getSettings });
  const [lines, setLines] = useState<string[]>([]);
  const [streaming, setStreaming] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lines]);

  const run = useMutation({
    mutationFn: api.runEtl,
    onMutate: () => {
      timers.current.forEach(clearTimeout);
      setLines([t('pipeline.connecting')]);
    },
    onSuccess: (result: EtlRun) => {
      setStreaming(true);
      setLines([]);
      result.log.forEach((line, i) => {
        timers.current.push(
          window.setTimeout(() => {
            setLines((l) => [...l, line]);
            if (i === result.log.length - 1) {
              setStreaming(false);
              toast.success(t('pipeline.finished', { count: result.rowsLoaded }));
              // refresh the tables once the log has finished
              qc.invalidateQueries({ queryKey: queryKeys.quality });
              qc.invalidateQueries({ queryKey: queryKeys.etlRuns });
              qc.invalidateQueries({ queryKey: ['warehouse'] }); // overview and KPIs read the new rows
              qc.invalidateQueries({ queryKey: queryKeys.notifications });
            }
          }, i * LINE_DELAY_MS),
        );
      });
    },
    onError: (e) => setLines((l) => [...l, `ERROR: ${e instanceof Error ? e.message : String(e)}`]),
  });

  const checks = quality.data ?? [];
  const count = (status: string) => checks.filter((c) => c.status === status).length;
  const waiting = checks.find((c) => c.status === 'WAIT')?.actual ?? 0;
  const busy = run.isPending || streaming;

  return (
    <Page>
      <Card
          title={t('pipeline.title')}
          right={
            <button type="button" className="btn-primary" onClick={() => run.mutate()} disabled={busy}>
              <Play size={ICON.sm} strokeWidth={ICON.stroke} /> {busy ? t('pipeline.running') : t('pipeline.run')}
            </button>
          }
        >

        <div ref={logRef} className="h-48 overflow-y-auto rounded-18 bg-terminal p-4 font-mono text-xs leading-5 text-terminal-text" role="log" aria-live="polite">
          {lines.length === 0 ? (
            <p className="text-terminal-text/70">{t('pipeline.logEmpty')}</p>
          ) : (
            lines.map((l, i) => (
              <p
                key={i}
                className={
                  l.startsWith('ERROR') ? 'text-terminal-danger' : l.startsWith('Loaded') ? 'font-semibold text-terminal-ok' : l.includes('COMMIT') ? 'text-terminal-ok' : ''
                }
              >
                {l}
              </p>
            ))
          )}
          {busy && <span className="inline-block h-3 w-1.5 animate-pulse bg-terminal-text/60" />}
        </div>
      </Card>

      <Card
        title={t('pipeline.qualityTitle')}
        right={quality.data && <span className="text-xs text-ink-40">{t('pipeline.qualitySummary', { pass: count('PASS'), fail: count('FAIL') })}{waiting > 0 && ` · ${t('pipeline.qualityWaiting', { count: waiting })}`}</span>}
      >
        {quality.isLoading ? (
          <TableSkeleton rows={6} cols={4} />
        ) : quality.error ? (
          <QueryError error={quality.error} onRetry={() => quality.refetch()} />
        ) : (
          <Table head={[t('pipeline.columns.check'), { label: t('pipeline.columns.actual'), num: true }, { label: t('pipeline.columns.expected'), num: true }, t('pipeline.columns.status')]}>
            {checks.map((c) => (
              <tr key={c.checkName} className={rowClass()}>
                <td className={cellClass}>{c.checkName}</td>
                <td className={numCell}>{fmtNum(c.actual)}</td>
                <td className={`${numCell} text-ink-40`}>{fmtNum(c.expected)}</td>
                <td className={cellClass}>
                  <StatusLabel tone={c.status === 'PASS' ? 'success' : c.status === 'WAIT' ? 'warning' : 'danger'}>{c.status}</StatusLabel>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title={t('pipeline.settingsTitle')}>
        <dl className="grid grid-cols-2 gap-x-10 gap-y-4 text-sm sm:grid-cols-[auto_auto_1fr]">
          <div>
            <dt className="text-xs text-ink-40">{t('pipeline.threshold')}</dt>
            <dd className="text-kpi font-medium tabular-nums">{settings.data ? settings.data.threshold.toFixed(2) : <Skeleton className="mt-1 h-6 w-12" />}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-40">{t('pipeline.stopRule')}</dt>
            <dd className="text-kpi font-medium tabular-nums">{settings.data ? settings.data.stopRuleCalls : <Skeleton className="mt-1 h-6 w-8" />}</dd>
          </div>
          <p className="col-span-2 self-center text-xs text-ink-80 sm:col-span-1">{t('pipeline.thresholdNote')}</p>
        </dl>
      </Card>

      <Card title={t('pipeline.historyTitle')} right={<span className="text-xs text-ink-40">{t('pipeline.historyHint')}</span>}>
        {runs.isLoading ? (
          <TableSkeleton rows={4} cols={7} />
        ) : runs.error ? (
          <QueryError error={runs.error} onRetry={() => runs.refetch()} />
        ) : (
          <Table
            head={[
              t('pipeline.columns.run'),
              t('pipeline.columns.started'),
              { label: t('pipeline.columns.duration'), num: true },
              { label: t('pipeline.columns.extracted'), num: true },
              { label: t('pipeline.columns.loaded'), num: true },
              { label: t('pipeline.columns.skipped'), num: true },
              t('pipeline.columns.status'),
            ]}
          >
            {(runs.data ?? []).map((r) => (
              <tr key={r.runId} className={rowClass()} title={r.message ?? undefined}>
                <td className={cellClass}>#{r.runId}</td>
                <td className={`${cellClass} tabular-nums`}>{fmtDateTime(r.startedAt)}</td>
                <td className={numCell}>
                  {r.finishedAt ? `${((new Date(r.finishedAt).getTime() - new Date(r.startedAt).getTime()) / 1000).toFixed(2)} s` : '–'}
                </td>
                <td className={numCell}>{r.rowsExtracted ?? '–'}</td>
                <td className={numCell}>{r.rowsLoaded}</td>
                <td className={numCell}>{r.rowsSkipped ?? '–'}</td>
                <td className={cellClass}>
                  <StatusLabel tone={r.status === 'failed' ? 'danger' : 'success'}>{r.status === 'failed' ? t('pipeline.failed') : t('pipeline.success')}</StatusLabel>
                </td>
              </tr>
            ))}
            {(runs.data ?? []).length === 0 && <EmptyRow colSpan={7}>{t('pipeline.noRuns')}</EmptyRow>}
          </Table>
        )}
      </Card>
    </Page>
  );
}
