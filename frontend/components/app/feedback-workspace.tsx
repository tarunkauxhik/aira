'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  useAgent,
  useLocalParticipant,
  useRoomContext,
  useSessionContext,
  useSessionMessages,
} from '@livekit/components-react';
import { FeedbackTable } from '@/components/app/feedback-table';
import { type FeedbackScope, type FeedbackView, useFeedback } from '@/hooks/useFeedback';
import sample from './feedback-sample.json';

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
      if (group) {
        group.count += 1;
      } else {
        groups.set(row.interviewerId, {
          id: row.interviewerId,
          interviewer: row.interviewer,
          count: 1,
        });
      }
    }
  }
  return { version: 1, scope, rows, groups: [...groups.values()] };
}

export function FeedbackWorkspace({
  onConnect,
  onVoiceChange,
}: {
  onConnect: () => void;
  onVoiceChange: (enabled: boolean) => void;
}) {
  const session = useSessionContext();
  const room = useRoomContext();
  const agent = useAgent();
  const { isMicrophoneEnabled } = useLocalParticipant();
  const { messages, send } = useSessionMessages(session);
  const view = useFeedback(agent.attributes?.['aira.feedback']);
  const [preview, setPreview] = useState(false);
  const [scope, setScope] = useState<FeedbackScope>(sample.scope);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState(false);
  const [changingVoice, setChangingVoice] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const connectionAttempt = useRef<AbortController | null>(null);
  const connected = session.isConnected;
  const ready = connected && !connecting && !!agent.identity;

  useEffect(() => {
    if (connected) input.current?.focus();
  }, [connected]);

  useEffect(() => {
    const element = transcript.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages]);

  async function connect() {
    const attempt = new AbortController();
    connectionAttempt.current = attempt;
    setError('');
    setConnecting(true);
    onVoiceChange(false);
    try {
      onConnect();
      await session.start({ signal: attempt.signal, tracks: { microphone: { enabled: false } } });
      setPreview(false);
    } catch {
      if (!attempt.signal.aborted) {
        await room.disconnect().catch(() => undefined);
        setError(
          'Could not connect to Aira. Check the local LiveKit setup or try the walkthrough.'
        );
      }
    } finally {
      connectionAttempt.current = null;
      setConnecting(false);
    }
  }

  async function end() {
    connectionAttempt.current?.abort();
    setText('');
    setError('');
    onVoiceChange(false);
    try {
      await session.end();
    } catch {
      setError('Could not close the session. Try again.');
    }
  }

  async function toggleVoice() {
    if (!ready || !agent.identity || changingVoice) return;
    const enable = !isMicrophoneEnabled;
    setChangingVoice(true);
    setError('');
    if (!enable) onVoiceChange(false);
    try {
      if (enable) await room.startAudio();
      await room.localParticipant.setMicrophoneEnabled(enable);
      await room.localParticipant.performRpc({
        destinationIdentity: agent.identity,
        method: 'aira.set_voice',
        payload: enable ? 'on' : 'off',
      });
      onVoiceChange(enable);
    } catch (cause) {
      onVoiceChange(false);
      await room.localParticipant.setMicrophoneEnabled(false).catch(() => undefined);
      const denied =
        cause instanceof Error &&
        (cause.name === 'NotAllowedError' || cause.name === 'PermissionDeniedError');
      setError(
        denied
          ? 'Microphone access was denied. You can keep typing or allow the microphone in your browser settings.'
          : 'Voice is unavailable. You can keep typing.'
      );
    } finally {
      setChangingVoice(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || !ready || sending) return;
    setSending(true);
    setError('');
    try {
      await send(message);
      setText((current) => (current.trim() === message ? '' : current));
      input.current?.focus();
    } catch {
      setError('Message could not be sent. Your draft is still here.');
    } finally {
      setSending(false);
    }
  }

  const agentStatus =
    agent.state === 'thinking'
      ? 'Aira is preparing a response…'
      : agent.state === 'speaking'
        ? 'Aira is responding…'
        : agent.state === 'failed'
          ? 'Aira is unavailable. End the session and try again.'
          : !agent.identity
            ? 'Waiting for the worker…'
            : isMicrophoneEnabled
              ? 'Microphone on'
              : 'Microphone off';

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
      <div className="workspace-grid">
        <section className="panel conversation" aria-labelledby="conversation-heading">
          <div className="section-heading">
            <h2 id="conversation-heading">Conversation</h2>
            <p role="status">
              {connecting
                ? 'Connecting to Aira…'
                : connected
                  ? agentStatus
                  : preview
                    ? 'Offline walkthrough'
                    : 'Ready to connect'}
            </p>
          </div>

          {connected ? (
            <>
              <div
                ref={transcript}
                role="log"
                aria-label="Transcript"
                className="transcript"
                tabIndex={0}
              >
                {messages.length ? (
                  messages.map((message) => (
                    <p key={message.id}>
                      <strong>{message.from?.isLocal ? 'You' : 'Aira'}</strong>
                      {message.message}
                    </p>
                  ))
                ) : (
                  <p>Try “Who still owes feedback after three days?”</p>
                )}
              </div>
              <form className="composer" onSubmit={submit}>
                <label htmlFor="message">Message Aira</label>
                <div className="actions">
                  <input
                    id="message"
                    name="message"
                    autoComplete="off"
                    ref={input}
                    value={text}
                    maxLength={1000}
                    onChange={(event) => setText(event.target.value)}
                  />
                  <button className="primary" disabled={!ready || !text.trim() || sending}>
                    {sending ? 'Sending…' : 'Send'}
                  </button>
                </div>
              </form>
              <div className="actions session-actions">
                <button
                  type="button"
                  aria-pressed={isMicrophoneEnabled}
                  disabled={!ready || changingVoice}
                  onClick={toggleVoice}
                >
                  {isMicrophoneEnabled ? 'Turn off microphone' : 'Turn on microphone'}
                </button>
                <button type="button" onClick={end}>
                  End session
                </button>
              </div>
            </>
          ) : (
            <div className="connect">
              <p>Connect to speak or type. The microphone stays off until you turn it on.</p>
              <div className="actions">
                <button type="button" className="primary" disabled={connecting} onClick={connect}>
                  {connecting ? 'Connecting…' : 'Connect to Aira'}
                </button>
                <button type="button" onClick={() => setPreview(true)} disabled={preview}>
                  Try sample data
                </button>
              </div>
              {preview && (
                <div className="actions sample-actions" aria-label="Sample questions">
                  {SAMPLE_ACTIONS.map(({ label, scope: change }) => (
                    <button
                      type="button"
                      key={label}
                      onClick={() => setScope({ ...scope, ...change })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </section>

        <FeedbackTable view={connected ? view : preview ? sampleView(scope) : null} />
      </div>
    </main>
  );
}
