import { useMemo } from 'react';

export type FeedbackScope = {
  department: string;
  overdueOnly: boolean;
  groupByInterviewer: boolean;
};

export type FeedbackRow = {
  id: string;
  role: string;
  department: string;
  interviewerId: string;
  interviewer: string;
  interviewAt: string;
  ageHours: number;
};

export type FeedbackView = {
  version: number;
  scope: FeedbackScope;
  rows: FeedbackRow[];
  groups: { id: string; interviewer: string; count: number }[];
};

function parseFeedback(raw: string | undefined): FeedbackView | null {
  if (!raw) return null;

  try {
    const data = JSON.parse(raw) as FeedbackView;
    if (
      data.version !== 1 ||
      typeof data.scope?.department !== 'string' ||
      typeof data.scope.overdueOnly !== 'boolean' ||
      typeof data.scope.groupByInterviewer !== 'boolean' ||
      !Array.isArray(data.rows) ||
      !Array.isArray(data.groups) ||
      data.rows.some(
        (row) =>
          typeof row?.id !== 'string' ||
          typeof row.role !== 'string' ||
          typeof row.department !== 'string' ||
          typeof row.interviewerId !== 'string' ||
          typeof row.interviewer !== 'string' ||
          typeof row.interviewAt !== 'string' ||
          !Number.isFinite(Date.parse(row.interviewAt)) ||
          !Number.isFinite(row.ageHours)
      ) ||
      data.groups.some(
        (group) =>
          typeof group?.id !== 'string' ||
          typeof group.interviewer !== 'string' ||
          !Number.isInteger(group.count)
      )
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function useFeedback(raw: string | undefined) {
  return useMemo(() => parseFeedback(raw), [raw]);
}
