'use client';

import { useState } from 'react';
import { TokenSource } from 'livekit-client';
import { useSession } from '@livekit/components-react';
import { AgentSessionProvider } from '@/components/agents-ui/agent-session-provider';
import { FeedbackWorkspace } from '@/components/app/feedback-workspace';

export function App() {
  const [{ tokenSource, allowConnection }] = useState(() => {
    const gate = Promise.withResolvers<void>();
    const endpoint = TokenSource.endpoint('/api/token');
    return {
      allowConnection: gate.resolve,
      tokenSource: TokenSource.custom(async (options) => {
        // The SDK prewarms connections on mount. Keep the walkthrough offline.
        await gate.promise;
        return endpoint.fetch(options, true);
      }),
    };
  });
  const session = useSession(tokenSource, { agentConnectTimeoutMilliseconds: 15000 });
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  return (
    <AgentSessionProvider session={session} muted={!voiceEnabled}>
      <FeedbackWorkspace onConnect={allowConnection} onVoiceChange={setVoiceEnabled} />
    </AgentSessionProvider>
  );
}
