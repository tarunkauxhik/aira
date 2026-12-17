'use client';

import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from 'react';
import { ConnectionState, LogLevel, RoomEvent, TokenSource, setLogLevel } from 'livekit-client';
import {
  useAgent,
  useLocalParticipant,
  useSession,
  useSessionContext,
  useSessionMessages,
} from '@livekit/components-react';
import { AgentSessionProvider } from '@/components/agents-ui/agent-session-provider';
import { FeedbackTable } from '@/components/app/feedback-table';
import { useFeedback } from '@/hooks/useFeedback';
import type { SessionTicket } from './app';

// Surface only Aira's fixed status messages and numeric connection timing.
setLogLevel(LogLevel.silent);

export function LiveFeedback({
  ticket,
  onExit,
}: {
  ticket: SessionTicket;
  onExit: (message?: string) => void;
}) {
  // Each explicit start gets one ticket and one disposable Room. The SDK may
  // refresh its token source on exit, but this source never makes a request.
  const [source] = useState(() => TokenSource.literal(ticket));
  const session = useSession(source, { agentConnectTimeoutMilliseconds: 15000 });
  const { room } = session;
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const exit = useEffectEvent(onExit);
  const start = useEffectEvent(async (signal: AbortSignal) => {
    const started = performance.now();
    await session.start({ signal, tracks: { microphone: { enabled: false } } });
    if (signal.aborted) return;
    setReady(true);
    if (process.env.NODE_ENV === 'development') {
      console.info('aira.connected', { durationMs: Math.round(performance.now() - started) });
    }
  });

  useEffect(() => {
    const attempt = new AbortController();
    let completed = false;
    const disconnected = () => {
      if (!attempt.signal.aborted)
        exit('The live session ended. Reconnect or continue with the walkthrough.');
    };
    room.on(RoomEvent.Disconnected, disconnected);
    // Defer startup until a committed mount, including React's dev effect replay.
    queueMicrotask(() => {
      if (attempt.signal.aborted) return;
      void start(attempt.signal).then(
        () => {
          completed = true;
        },
        () => {
          if (!attempt.signal.aborted)
            exit('Could not connect to Aira. You can retry or try the walkthrough.');
        }
      );
    });
    return () => {
      room.off(RoomEvent.Disconnected, disconnected);
      attempt.abort();
      if (completed && room.state !== ConnectionState.Disconnected) {
        void room.disconnect().catch(() => undefined);
      }
    };
  }, [room]);

  return (
    <AgentSessionProvider session={session} muted={!voiceEnabled}>
      <Conversation ready={ready} onVoiceChange={setVoiceEnabled} onEnd={() => onExit()} />
    </AgentSessionProvider>
  );
}

function Conversation({
  ready,
  onVoiceChange,
  onEnd,
}: {
  ready: boolean;
  onVoiceChange: (enabled: boolean) => void;
  onEnd: () => void;
}) {
  const session = useSessionContext();
  const { room } = session;
  const { identity, state, attributes } = useAgent();
  const { isMicrophoneEnabled } = useLocalParticipant();
  const { messages, send } = useSessionMessages(session);
  const view = useFeedback(attributes?.['aira.feedback']);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [changingVoice, setChangingVoice] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const followsTranscript = useRef(true);
  const canSend = ready && session.isConnected && !!identity;

  useEffect(() => {
    if (ready) input.current?.focus();
  }, [ready]);

  useEffect(() => {
    const element = transcript.current;
    if (element && followsTranscript.current) element.scrollTop = element.scrollHeight;
  }, [messages]);

  async function toggleVoice() {
    if (!canSend || !identity || changingVoice) return;
    const enable = !isMicrophoneEnabled;
    setChangingVoice(true);
    setError('');
    if (!enable) onVoiceChange(false);
    try {
      if (enable) await room.startAudio();
      if (room.state !== ConnectionState.Connected) return;
      await room.localParticipant.setMicrophoneEnabled(enable);
      if (room.state !== ConnectionState.Connected) {
        await room.localParticipant.setMicrophoneEnabled(false);
        return;
      }
      await room.localParticipant.performRpc({
        destinationIdentity: identity,
        method: 'aira.set_voice',
        payload: enable ? 'on' : 'off',
        responseTimeout: 4000,
      });
      if (room.state === ConnectionState.Connected) onVoiceChange(enable);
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
    if (!message || !canSend || sending) return;
    setSending(true);
    setError('');
    followsTranscript.current = true;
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

  const status =
    room.state === ConnectionState.Reconnecting
      ? 'Reconnecting…'
      : state === 'failed'
        ? 'Aira is unavailable. End the session and try again.'
        : !ready
          ? 'Connecting to Aira…'
          : state === 'thinking'
            ? 'Aira is checking feedback…'
            : state === 'speaking'
              ? 'Aira is responding…'
              : isMicrophoneEnabled
                ? 'Microphone on'
                : 'Microphone off';

  return (
    <div className="workspace-grid">
      <section className="panel conversation" aria-labelledby="conversation-heading">
        <div className="section-heading">
          <h2 id="conversation-heading">Conversation</h2>
          <p role="status">{status}</p>
        </div>
        <div
          ref={transcript}
          role="log"
          aria-live="off"
          aria-label="Transcript"
          className="transcript"
          tabIndex={0}
          onScroll={(event) => {
            const element = event.currentTarget;
            followsTranscript.current =
              element.scrollHeight - element.scrollTop - element.clientHeight < 32;
          }}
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
              ref={input}
              autoComplete="off"
              value={text}
              maxLength={1000}
              onChange={(event) => setText(event.target.value)}
            />
            <button className="primary" disabled={!canSend || !text.trim() || sending}>
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>
        <div className="actions session-actions">
          <button
            type="button"
            aria-pressed={isMicrophoneEnabled}
            disabled={!canSend || changingVoice}
            onClick={toggleVoice}
          >
            {isMicrophoneEnabled ? 'Turn off microphone' : 'Turn on microphone'}
          </button>
          <button type="button" onClick={onEnd}>
            {ready ? 'End session' : 'Cancel'}
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
      <FeedbackTable view={view} />
    </div>
  );
}
