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


def test_benchmark_deduplicates_current_and_uses_listed_ids_only():
    script = Path(__file__).resolve().parents[1] / "scripts/benchmark_models.py"
    candidates = runpy.run_path(str(script))["candidates"]
    current = "fixture/minimax-m3.1-flash"
    flash = "fixture/deepseek-flash"
    assert dict(candidates([{"id": current}, {"id": flash}], current)) == {
        "Current": current,
        "DeepSeek Flash": flash,
    }


def test_promotion_rejects_a_faster_median_with_a_slower_tail():
    script = Path(__file__).resolve().parents[1] / "scripts/benchmark_models.py"
    benchmark = runpy.run_path(str(script))
    result = benchmark["Result"]
    should_switch = benchmark["should_switch"]

    def retest(*tools):
        return [result(0.5, tool, 2, True, True) for tool in (*tools, None)]

    current = retest(1.2, 1.3, 1.4)
    assert not should_switch(current, retest(0.9, 1.0, 1.5))
    assert not should_switch(current, retest(1.15, 1.2, 1.25))
    assert not should_switch(current[:-1], retest(0.8, 0.9, 1.0))
    assert should_switch(current, retest(0.8, 0.9, 1.0))
