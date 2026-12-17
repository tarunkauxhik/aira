'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { FeedbackScope, FeedbackView } from '@/hooks/useFeedback';
import sample from './feedback-sample.json';
import { FeedbackTable } from './feedback-table';

const LiveFeedback = dynamic(
  () => import('./feedback-workspace').then((module) => module.LiveFeedback),
  {
    ssr: false,
    loading: () => <p role="status">Loading the live workspace…</p>,
  }
);

export type SessionTicket = { serverUrl: string; participantToken: string };

const SAMPLE_ACTIONS: { label: string; scope: Partial<FeedbackScope> }[] = [
  {
    label: 'All pending',
    scope: { department: 'all', overdueOnly: false, groupByInterviewer: false },
  },
  { label: 'Overdue', scope: { overdueOnly: true } },
  { label: 'Engineering only', scope: { department: 'Engineering' } },
  { label: 'Group by interviewer', scope: { groupByInterviewer: true } },
  { label: 'All departments', scope: { department: 'all' } },
];

function sampleView(scope: FeedbackScope): FeedbackView {
  const rows = sample.rows.filter(
    (row) =>
      (scope.department === 'all' || row.department === scope.department) &&
      (!scope.overdueOnly || row.ageHours > 72)
  );
  const groups = new Map<string, FeedbackView['groups'][number]>();
  if (scope.groupByInterviewer) {
    for (const row of rows) {
      const group = groups.get(row.interviewerId);
      if (group) group.count += 1;
      else
        groups.set(row.interviewerId, {
          id: row.interviewerId,
          interviewer: row.interviewer,
          count: 1,
        });
    }
  }
  return { version: 1, scope, rows, groups: [...groups.values()] };
}

export function App() {
  const [preview, setPreview] = useState(false);
  const [scope, setScope] = useState<FeedbackScope>(sample.scope);
  const [ticket, setTicket] = useState<SessionTicket>();
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);
  const connectButton = useRef<HTMLButtonElement>(null);
  const view = useMemo(() => sampleView(scope), [scope]);

  useEffect(() => () => pending.current?.abort(), []);

  async function connect() {
    if (pending.current) return;
    const attempt = new AbortController();
    pending.current = attempt;
    setError('');
    setConnecting(true);
    try {
      const response = await fetch('/api/token', {
        method: 'POST',
        cache: 'no-store',
        signal: AbortSignal.any([attempt.signal, AbortSignal.timeout(10000)]),
      });
      if (!response.ok) throw new Error('Live session unavailable');
      const data: Partial<SessionTicket> = await response.json();
      if (typeof data.serverUrl !== 'string' || typeof data.participantToken !== 'string') {
        throw new Error('Invalid session ticket');
      }
      if (!attempt.signal.aborted) {
        setTicket({ serverUrl: data.serverUrl, participantToken: data.participantToken });
      }
    } catch {
      if (!attempt.signal.aborted)
        setError('Could not connect to Aira. You can retry or try the walkthrough.');
    } finally {
      if (pending.current === attempt) {
        pending.current = null;
        setConnecting(false);
      }
    }
  }

  function leave(message = '') {
    setError(message);
    setTicket(undefined);
    requestAnimationFrame(() => connectButton.current?.focus());
  }

  return (
    <main className="workspace">
      <header className="masthead">
        <p className="wordmark">Aira</p>
        <span>Synthetic demo</span>
      </header>
      <div className="intro">
        <h1>Follow up on interview feedback</h1>
        <p>Ask who still owes feedback, narrow by department, or group by interviewer.</p>
      </div>
      {ticket ? (
        <LiveFeedback ticket={ticket} onExit={leave} />
      ) : (
        <div className="workspace-grid">
          <section className="panel conversation" aria-labelledby="conversation-heading">
            <div className="section-heading">
              <h2 id="conversation-heading">Conversation</h2>
              <p role="status">
                {connecting
                  ? 'Connecting to Aira…'
                  : preview
                    ? 'Offline walkthrough'
                    : 'Ready to connect'}
              </p>
            </div>
            <div className="connect">
              <p>Connect to speak or type. The microphone stays off until you turn it on.</p>
              <div className="actions">
                <button
                  type="button"
                  ref={connectButton}
                  className="primary"
                  disabled={connecting}
                  onClick={connect}
                >
                  {connecting ? 'Connecting…' : 'Connect to Aira'}
                </button>
                {connecting && (
                  <button type="button" onClick={() => pending.current?.abort()}>
                    Cancel
                  </button>
                )}
                <button type="button" onClick={() => setPreview(true)} disabled={preview}>
                  Try sample data
                </button>
              </div>
              {preview && (
                <div className="actions sample-actions" aria-label="Sample questions">
                  {SAMPLE_ACTIONS.map(({ label, scope: change }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setScope((previous) => ({ ...previous, ...change }))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </section>
          <FeedbackTable view={preview ? view : null} />
        </div>
      )}
    </main>
  );
}
