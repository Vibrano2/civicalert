import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { Button } from './Button';
import { api, apiErrorText } from '../../services/apiClient';

const REASONS = [
  { value: 'inaccurate', label: 'Inaccurate information' },
  { value: 'personal_data', label: 'Contains personal data' },
  { value: 'abusive', label: 'Abusive content' },
  { value: 'spam', label: 'Spam' },
  { value: 'other', label: 'Other concern' },
];

/**
 * Public flagging of a published report (live mode only). Sends the flag
 * to the moderation queue; success is shown only on the API's response.
 */
export const FlagReportForm: React.FC<{ publicId: string }> = ({ publicId }) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('inaccurate');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (feedback) {
    return (
      <p role="status" className="text-xs text-[#0B7A3E] bg-[#E8F5EC] border border-[#0B7A3E]/30 rounded-lg p-3">
        {feedback}
      </p>
    );
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F2747] underline"
      >
        <Flag className="w-3.5 h-3.5" /> Flag this report for moderation review
      </button>
    );
  }
  return (
    <form
      className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await api.flagReport(publicId, reason, details.trim());
          setFeedback(res.message);
        } catch (err) {
          setError(apiErrorText(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider">
        Reason
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1 w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm normal-case tracking-normal min-h-[44px]"
        >
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider">
        Details (optional)
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={2}
          maxLength={500}
          className="mt-1 w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm normal-case tracking-normal"
          placeholder="What should a moderator check?"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" isLoading={busy}>
          Send flag to moderators
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      <p className="text-xs text-slate-500">
        One flag per report per day. Flagging asks CivicAlert moderators to review; it does
        not remove the report automatically.
      </p>
    </form>
  );
};
