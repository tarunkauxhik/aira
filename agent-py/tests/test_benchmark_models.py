import json
import runpy
from contextlib import nullcontext
from pathlib import Path

import pytest

from feedback import FeedbackScope


@pytest.mark.parametrize(
    "extra, expected", [(None, True), (" trailing garbage", False)]
)
def test_benchmark_scores_complete_tool_arguments(monkeypatch, extra, expected):
    script = Path(__file__).resolve().parents[1] / "scripts/benchmark_models.py"
    stream = runpy.run_path(str(script))["stream"]

    def event(function, call_id=None):
        tool_call = {"index": 0, "function": function}
        if call_id:
            tool_call["id"] = call_id
        payload = {"choices": [{"delta": {"tool_calls": [tool_call]}}]}
        return ("data: " + json.dumps(payload)).encode()

    chunks = [
        event({"name": "list_pending_feedback", "arguments": '{"overdue'}, "synthetic"),
        event({"arguments": '_only":true}'}),
    ]
    if extra:
        chunks.append(event({"arguments": extra}))

    monkeypatch.setitem(stream.__globals__, "call", lambda *args: nullcontext(chunks))
    result, _, _ = stream(
        None, "", "", "mock", [], {"overdue_only": True}, FeedbackScope()
    )
    assert result.streamed
    assert result.correct is expected
    assert (result.tool is not None) is expected
