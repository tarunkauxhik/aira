import { NextResponse } from 'next/server';
import { AccessToken, RoomAgentDispatch, RoomConfiguration } from 'livekit-server-sdk';
import { randomUUID } from 'node:crypto';

export const revalidate = 0;

export async function POST() {
  if (process.env.NODE_ENV !== 'development') {
    return new NextResponse('Live sessions are disabled in this build.', { status: 403 });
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
