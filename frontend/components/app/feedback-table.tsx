import { memo } from 'react';
import type { FeedbackRow, FeedbackView } from '@/hooks/useFeedback';

const interviewDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

function InterviewRows({ rows }: { rows: FeedbackRow[] }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} aria-label="Feedback rows" role="region">
      <table>
        <thead>
          <tr>
            <th scope="col">Role</th>
            <th scope="col">Department</th>
            <th scope="col">Interviewer</th>
            <th scope="col">Interview (IST)</th>
            <th scope="col">Age</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.role}</th>
              <td>{row.department}</td>
              <td>{row.interviewer}</td>
              <td>
                <time dateTime={row.interviewAt}>
                  {interviewDate.format(new Date(row.interviewAt))}
                </time>
              </td>
              <td className="tabular-nums">{row.ageHours}h</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const FeedbackTable = memo(function FeedbackTable({ view }: { view: FeedbackView | null }) {
  return (
    <section className="panel results" aria-labelledby="feedback-heading">
      <div className="section-heading">
        <h2 id="feedback-heading">Interview feedback</h2>
        {view && (
          <p role="status" className="tabular-nums">
            {view.rows.length} {view.rows.length === 1 ? 'interview' : 'interviews'} ·{' '}
            {view.scope.department === 'all' ? 'All departments' : view.scope.department}
            {view.scope.overdueOnly && ' · Over 72 hours'}
          </p>
        )}
      </div>
      {!view ? (
        <p className="empty">Ask Aira for pending interview feedback to see the results here.</p>
      ) : view.rows.length === 0 ? (
        <p className="empty">No pending interviews match these filters.</p>
      ) : view.scope.groupByInterviewer ? (
        view.groups.map((group) => (
          <div className="feedback-group" key={group.id}>
            <h3 className="tabular-nums">
              {group.interviewer} · {group.count}
            </h3>
            <InterviewRows rows={view.rows.filter((row) => row.interviewerId === group.id)} />
          </div>
        ))
      ) : (
        <InterviewRows rows={view.rows} />
      )}
    </section>
  );
});
