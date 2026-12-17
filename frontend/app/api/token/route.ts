import { NextResponse } from 'next/server';
import { AccessToken, RoomAgentDispatch, RoomConfiguration, TrackSource } from 'livekit-server-sdk';
import { randomUUID } from 'node:crypto';

export const revalidate = 0;

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== 'development') {
    return new NextResponse('Live sessions are disabled in this build.', { status: 403 });
  }

  const url = new URL(request.url);
  const host = request.headers.get('host') ?? url.host;
  // Next on Windows may normalize request.url to localhost despite the browser's Host.
  if (
    !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host) ||
    request.headers.get('origin') !== url.protocol + '//' + host
  ) {
    return new NextResponse('Live sessions require a same-origin local request.', { status: 403 });
  }

  // Next may present even a bodyless POST as an already closed stream.
  const body = request.body?.getReader();
  if (body && !(await body.read()).done) {
    void body.cancel().catch(() => undefined);
    return new NextResponse('Live sessions use server-controlled settings.', { status: 400 });
  }

  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL?.trim() || !LIVEKIT_API_KEY?.trim() || !LIVEKIT_API_SECRET?.trim()) {
    return new NextResponse('LiveKit configuration is missing.', { status: 503 });
  }

  try {
    const roomName = 'aira-' + randomUUID();
    const participantName = 'HR partner';
    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: 'guest-' + randomUUID(),
      name: participantName,
      ttl: '15m',
    });

    token.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canPublishSources: [TrackSource.MICROPHONE],
      canPublishData: true,
      canSubscribe: true,
    });

    token.roomConfig = new RoomConfiguration({
      agents: [
        new RoomAgentDispatch({
          agentName: process.env.AGENT_NAME?.trim() || 'agent-py',
          deployment: process.env.AGENT_DEPLOYMENT?.trim() || '',
        }),
      ],
    });

    return NextResponse.json(
      {
        serverUrl: LIVEKIT_URL,
        roomName,
        participantName,
        participantToken: await token.toJwt(),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return new NextResponse('Could not create a live session.', { status: 500 });
  }
}
