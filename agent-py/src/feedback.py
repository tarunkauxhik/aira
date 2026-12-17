from collections import Counter
from dataclasses import dataclass, replace
from datetime import datetime, timedelta

# Six pending interviews, one completed scorecard, and one cancellation.
# Ages are relative to the session clock so the walkthrough stays reproducible.
_FIXTURE = (
    ("INT-01", "Backend Engineer", "Engineering", "maya", "Maya Rao", 120, "pending"),
    ("INT-02", "Frontend Engineer", "Engineering", "maya", "Maya Rao", 104, "pending"),
    (
        "INT-03",
        "Platform Engineer",
        "Engineering",
        "arjun",
        "Arjun Mehta",
        90,
        "pending",
    ),
    ("INT-04", "Talent Partner", "People", "neha", "Neha Shah", 80, "pending"),
    ("INT-05", "Product Designer", "Design", "isha", "Isha Sen", 72, "pending"),
    (
        "INT-06",
        "Engineering Manager",
        "Engineering",
        "arjun",
        "Arjun Mehta",
        24,
        "pending",
    ),
    ("INT-07", "Product Manager", "Product", "isha", "Isha Sen", 18, "completed"),
    ("INT-08", "Recruiter", "People", "neha", "Neha Shah", 96, "cancelled"),
)
_DEPARTMENTS = {row[2].lower(): row[2] for row in _FIXTURE} | {"all": "all"}


@dataclass(frozen=True)
class FeedbackScope:
    department: str = "all"
    overdue_only: bool = False
    group_by_interviewer: bool = False

    def update(
        self,
        *,
        department: str | None = None,
        overdue_only: bool | None = None,
        group_by_interviewer: bool | None = None,
    ) -> "FeedbackScope":
        if isinstance(department, str):
            department = _DEPARTMENTS.get(department.strip().lower(), "")
        if department is not None and department not in _DEPARTMENTS.values():
            raise ValueError("Use Engineering, Design, People, Product, or all.")
        if any(
            value is not None and not isinstance(value, bool)
            for value in (overdue_only, group_by_interviewer)
        ):
            raise ValueError("Overdue and grouping filters must be true or false.")
        return replace(
            self,
            department=self.department if department is None else department,
            overdue_only=self.overdue_only if overdue_only is None else overdue_only,
            group_by_interviewer=(
                self.group_by_interviewer
                if group_by_interviewer is None
                else group_by_interviewer
            ),
        )


@dataclass(frozen=True)
class FeedbackSession:
    now: datetime

    def view(self, scope: FeedbackScope) -> dict:
        rows = [
            {
                "id": interview_id,
                "role": role,
                "department": department,
                "interviewerId": owner_id,
                "interviewer": owner,
                "interviewAt": (self.now - timedelta(hours=age)).isoformat(),
                "ageHours": age,
            }
            for interview_id, role, department, owner_id, owner, age, status in _FIXTURE
            if status == "pending"
            and (scope.department == "all" or department == scope.department)
            and (not scope.overdue_only or timedelta(hours=age) > timedelta(days=3))
        ]
        groups = []
        if scope.group_by_interviewer:
            counts = Counter(row["interviewerId"] for row in rows)
            names = {row["interviewerId"]: row["interviewer"] for row in rows}
            groups = [
                {"id": owner_id, "interviewer": names[owner_id], "count": count}
                for owner_id, count in counts.items()
            ]
        return {
            "version": 1,
            "scope": {
                "department": scope.department,
                "overdueOnly": scope.overdue_only,
                "groupByInterviewer": scope.group_by_interviewer,
            },
            "rows": rows,
            "groups": groups,
        }
