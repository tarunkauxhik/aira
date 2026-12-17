import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from feedback import FeedbackScope, FeedbackSession

NOW = datetime(2026, 12, 18, 9, tzinfo=UTC)


def test_pending_excludes_completed_and_cancelled():
    session = FeedbackSession(NOW)
    rows = session.view(FeedbackScope())["rows"]
    assert len(rows) == 6
    assert {row["id"] for row in rows} == {f"INT-{n:02}" for n in range(1, 7)}


def test_overdue_is_strict_at_72_hours():
    session = FeedbackSession(NOW)
    pending = session.view(FeedbackScope())["rows"]
    boundary = next(row for row in pending if row["id"] == "INT-05")
    assert datetime.fromisoformat(boundary["interviewAt"]) == NOW - timedelta(days=3)
    assert boundary["ageHours"] == 72
    overdue = session.view(FeedbackScope(overdue_only=True))["rows"]
    assert len(overdue) == 4
    assert all(row["ageHours"] > 72 for row in overdue)


def test_follow_up_filters_and_groups_then_restores_departments():
    scope = FeedbackScope().update(overdue_only=True)
    scope = scope.update(department=" Engineering ")
    scope = scope.update(group_by_interviewer=True)
    session = FeedbackSession(NOW)
    result = session.view(scope)
    assert len(result["rows"]) == 3
    assert {row["department"] for row in result["rows"]} == {"Engineering"}
    assert {group["id"]: group["count"] for group in result["groups"]} == {
        "maya": 2,
        "arjun": 1,
    }
    restored = session.view(scope.update(department="all"))
    assert len(restored["rows"]) == 4
    assert restored["scope"] == {
        "department": "all",
        "overdueOnly": True,
        "groupByInterviewer": True,
    }


@pytest.mark.parametrize(
    "change",
    [
        {"department": "Unknown"},
        {"department": ""},
        {"department": 17},
        {"overdue_only": "false"},
        {"group_by_interviewer": 1},
    ],
)
def test_invalid_inputs_do_not_change_scope(change):
    original = FeedbackScope(department="Engineering", overdue_only=True)
    with pytest.raises(ValueError):
        original.update(**change)
    assert original == FeedbackScope(department="Engineering", overdue_only=True)


def test_sessions_have_independent_clocks_and_results():
    first = FeedbackSession(NOW)
    second = FeedbackSession(NOW + timedelta(days=1))
    scope = FeedbackScope(overdue_only=True)
    first_view = first.view(scope)
    second_rows = second.view(scope)["rows"]
    first_date = datetime.fromisoformat(first_view["rows"][0]["interviewAt"])
    second_date = datetime.fromisoformat(second_rows[0]["interviewAt"])
    assert second_date - first_date == timedelta(days=1)
    first_view["rows"].clear()
    assert len(first.view(scope)["rows"]) == 4


def test_frontend_sample_matches_worker_data():
    path = (
        Path(__file__).resolve().parents[2]
        / "frontend/components/app/feedback-sample.json"
    )
    assert json.loads(path.read_text(encoding="utf-8")) == FeedbackSession(NOW).view(
        FeedbackScope()
    )
