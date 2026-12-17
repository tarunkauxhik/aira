import json
from datetime import UTC, datetime
from unittest.mock import AsyncMock, Mock

import pytest
from livekit.agents import AgentSession, ToolError
from livekit.agents.llm import LLM, ChatChunk, ChoiceDelta, FunctionToolCall, LLMStream
from livekit.agents.types import DEFAULT_API_CONNECT_OPTIONS

import agent

NOW = datetime(2026, 12, 18, 9, tzinfo=UTC)


class ScriptedModel(LLM):
    """Stream tool calls and ground every reply in the SDK's latest tool result."""

    def chat(
        self,
        *,
        chat_ctx,
        tools=None,
        conn_options=DEFAULT_API_CONNECT_OPTIONS,
        **kwargs,
    ):
        return ScriptedStream(
            self, chat_ctx=chat_ctx, tools=tools or [], conn_options=conn_options
        )


class ScriptedStream(LLMStream):
    async def _run(self):
        item = self._chat_ctx.items[-1]
        if item.type == "function_call_output":
            reply = str(json.loads(item.output)["count"])
            delta = ChoiceDelta(role="assistant", content=reply)
        else:
            request = (item.text_content or "").lower()
            if "engineering" in request:
                args = '{"department":"Engineering"}'
            elif "all departments" in request:
                args = '{"department":"all"}'
            else:
                args = '{"overdue_only":true}'
            delta = ChoiceDelta(
                role="assistant",
                tool_calls=[
                    FunctionToolCall(
                        name="list_pending_feedback", arguments=args, call_id=item.id
                    )
                ],
            )
        self._event_ch.send_nowait(ChatChunk(id=item.id, delta=delta))


@pytest.mark.asyncio
async def test_tools_publish_and_keep_scope_in_one_session(monkeypatch):
    model = ScriptedModel()
    monkeypatch.setattr(agent, "create_llm", lambda: model)
    publish = AsyncMock()
    first = agent.Aira(NOW, publish)
    other = agent.Aira(NOW, AsyncMock())
    async with AgentSession() as session:
        await session.start(first)
        for prompt, count in (
            (
                "Overdue feedback",
                "4 interviews are awaiting feedback for over 72 hours.",
            ),
            (
                "Engineering only",
                "3 interviews are awaiting feedback in Engineering for over 72 hours.",
            ),
            (
                "Show all departments again",
                "4 interviews are awaiting feedback for over 72 hours.",
            ),
        ):
            result = await session.run(user_input=prompt)
            result.expect.next_event().is_function_call(name="list_pending_feedback")
            result.expect.next_event().is_function_call_output()
            reply = result.expect.next_event().is_message(role="assistant")
            assert reply.event().item.text_content == count
            result.expect.no_more_events()

    assert [len(call.args[0]["rows"]) for call in publish.await_args_list] == [4, 3, 4]
    result = json.loads(
        await other.list_pending_feedback(
            {}, Mock(speech_handle=Mock(interrupted=False))
        )
    )
    assert result["count"] == 6


@pytest.mark.asyncio
async def test_invalid_tool_argument_preserves_previous_view(monkeypatch):
    monkeypatch.setattr(agent, "create_llm", lambda: ScriptedModel())
    publish = AsyncMock()
    assistant = agent.Aira(NOW, publish)
    context = Mock(speech_handle=Mock(interrupted=False))
    await assistant.list_pending_feedback({"overdue_only": True}, context)
    with pytest.raises(ToolError):
        await assistant.list_pending_feedback({"department": "Unknown"}, context)
    with pytest.raises(ToolError):
        await assistant.list_pending_feedback({"sort": "random"}, context)
    assert publish.await_count == 1
    result = json.loads(await assistant.list_pending_feedback({}, context))
    assert result["count"] == 4


def test_adapter_uses_environment_without_making_a_request(monkeypatch):
    adapter = Mock()
    monkeypatch.setattr(agent.openai, "LLM", adapter)
    monkeypatch.setenv("OPENAI_BASE_URL", "https://example.invalid/v1")
    monkeypatch.setenv("OPENAI_API_KEY", "offline-test")
    monkeypatch.setenv("OPENAI_MODEL", "offline-model")
    assert agent.create_llm() is adapter.return_value
    adapter.assert_called_once_with(
        base_url="https://example.invalid/v1",
        api_key="offline-test",
        model="offline-model",
    )
