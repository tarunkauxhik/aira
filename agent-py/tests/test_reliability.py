import asyncio
import json
from datetime import UTC, datetime
from unittest.mock import AsyncMock, Mock, call

import pytest
from livekit.agents import AgentSession, StopResponse
from livekit.agents.llm import LLM, ChatChunk, ChoiceDelta, FunctionToolCall, LLMStream

import agent


class FixtureModel(LLM):
    def __init__(self, behavior):
        super().__init__()
        self.behavior = behavior
        self.calls = 0
        self.closed = asyncio.Event()

    def chat(self, *, chat_ctx, tools, conn_options, **_options):
        self.calls += 1
        return FixtureStream(
            self, chat_ctx=chat_ctx, tools=tools, conn_options=conn_options
        )


class FixtureStream(LLMStream):
    async def _run(self):
        item = self._chat_ctx.items[-1]
        model = self._llm
        if model.behavior == "timeout":
            try:
                await asyncio.Event().wait()
            finally:
                model.closed.set()
        if item.type == "function_call_output":
            self._event_ch.send_nowait(
                ChatChunk(id="wrong-count", delta=ChoiceDelta(content="999 interviews"))
            )
            return
        tool = FunctionToolCall(
            name="list_pending_feedback",
            arguments='{"overdue_only":true}',
            call_id="test",
        )
        self._event_ch.send_nowait(
            ChatChunk(
                id="first",
                delta=ChoiceDelta(
                    content="Private fixture content",
                    tool_calls=[tool, tool]
                    if model.behavior == "duplicate"
                    else [tool],
                ),
            )
        )


@pytest.mark.asyncio
@pytest.mark.parametrize("behavior", ["normal", "duplicate"])
async def test_only_one_valid_tool_and_trusted_summary(monkeypatch, behavior):
    model = FixtureModel(behavior)
    monkeypatch.setattr(agent, "create_llm", lambda: model)
    publish = AsyncMock()
    async with AgentSession() as session:
        await session.start(agent.Aira(datetime.now(UTC), publish))
        result = await session.run(user_input="Show overdue feedback")
        if behavior == "normal":
            result.expect.next_event().is_function_call(name="list_pending_feedback")
            result.expect.next_event().is_function_call_output()
        reply = result.expect.next_event().is_message(role="assistant").event().item
        assert "Private fixture content" not in reply.text_content
        if behavior == "normal":
            assert (
                reply.text_content
                == "4 interviews are awaiting feedback for over 72 hours."
            )
        result.expect.no_more_events()
    assert model.calls == 1
    assert publish.await_count == int(behavior == "normal")


@pytest.mark.asyncio
async def test_model_deadline_closes_stream_and_reports_recovery(monkeypatch):
    model = FixtureModel("timeout")
    monkeypatch.setattr(agent, "create_llm", lambda: model)
    monkeypatch.setattr(agent, "MODEL_DEADLINE_SECONDS", 0.02, raising=False)
    publish = AsyncMock()
    async with AgentSession() as session:
        await session.start(agent.Aira(datetime.now(UTC), publish))
        async with asyncio.timeout(0.75):
            result = await session.run(user_input="Show overdue feedback")
        reply = result.expect.next_event().is_message(role="assistant").event().item
        assert "try again" in reply.text_content.lower()
        assert model.closed.is_set()
        publish.assert_not_awaited()


@pytest.mark.asyncio
async def test_interrupted_query_waiting_to_publish_cannot_change_scope(monkeypatch):
    monkeypatch.setattr(agent, "create_llm", lambda: FixtureModel("normal"))
    entered = asyncio.Event()
    release = asyncio.Event()

    async def first_publication(_view):
        if publish.await_count == 1:
            entered.set()
            await release.wait()

    publish = AsyncMock(side_effect=first_publication)
    assistant = agent.Aira(datetime.now(UTC), publish)
    current = Mock(speech_handle=Mock(interrupted=False))
    abandoned = Mock(speech_handle=Mock(interrupted=False))
    async with asyncio.TaskGroup() as tasks:
        tasks.create_task(
            assistant.list_pending_feedback({"overdue_only": True}, current)
        )
        await entered.wait()

        async def obsolete_query():
            with pytest.raises(StopResponse):
                await assistant.list_pending_feedback(
                    {"department": "Design"}, abandoned
                )

        tasks.create_task(obsolete_query())
        await asyncio.sleep(0)
        abandoned.speech_handle.interrupted = True
        correction = tasks.create_task(
            assistant.list_pending_feedback({"department": "Engineering"}, current)
        )
        release.set()

    assert [len(call.args[0]["rows"]) for call in publish.await_args_list] == [4, 3]
    assert json.loads(correction.result())["count"] == 3


@pytest.mark.asyncio
async def test_worker_starts_without_audio_or_recording_and_requires_voice_opt_in(
    monkeypatch,
):
    worker = Mock()
    worker.attach_mock(AsyncMock(), "start")
    worker.room_io.linked_participant.identity = "guest"
    monkeypatch.setattr(agent, "AgentSession", lambda **_options: worker)
    monkeypatch.setattr(agent, "Aira", Mock())
    monkeypatch.setattr(agent.logging, "disable", Mock())
    monkeypatch.setattr(agent.inference, "STT", Mock())
    monkeypatch.setattr(agent.inference, "TTS", Mock())
    monkeypatch.setattr(agent.inference, "TurnDetector", Mock())
    monkeypatch.setattr(agent.ai_coustics, "audio_enhancement", Mock(return_value=None))

    local = Mock()
    context = Mock(
        connect=AsyncMock(),
        room=Mock(local_participant=local, remote_participants={"guest": Mock()}),
    )
    handlers = {}

    def register(name):
        def capture(handler):
            handlers[name] = handler
            return handler

        return capture

    local.register_rpc_method.side_effect = register
    context.room.on.side_effect = register
    await agent.run_aira(context)
    assert worker.mock_calls[:2] == [
        call.input.set_audio_enabled(False),
        call.output.set_audio_enabled(False),
    ]
    assert worker.start.await_args.kwargs["record"] is False
    voice = handlers["aira.set_voice"]
    with pytest.raises(agent.rtc.RpcError):
        await voice(Mock(caller_identity="other-participant", payload="on"))
    await voice(Mock(caller_identity="guest", payload="on"))
    worker.input.set_audio_enabled.assert_called_with(True)
    worker.output.set_audio_enabled.assert_called_with(True)
    await voice(Mock(caller_identity="guest", payload="off"))
    worker.input.set_audio_enabled.assert_called_with(False)
    worker.output.set_audio_enabled.assert_called_with(False)

    guest_left = handlers["participant_disconnected"]
    guest_left(Mock(identity="other-participant"))
    worker.shutdown.assert_not_called()
    guest_left(Mock(identity="guest-disconnected"))
    worker.shutdown.assert_called_once_with(drain=False)
