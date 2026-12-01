import { useState } from 'react';
import { api } from '../api';
import { parseMembers } from '../utils';
import { Field, TextArea, PrimaryButton, ErrorBox } from './ui';

const EMPTY = { name: '', captain_name: '', captain_email: '', members: '' };

// Registers a team in one tournament. The server enforces duplicates and capacity;
// its message is shown as-is, so the organiser always sees the real reason.
export default function RegisterTeamForm({ tournamentId, onDone }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setOk(''); };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setOk('');
    if (form.name.trim().length < 2) return setError('Team name must be at least 2 characters');
    if (form.captain_name.trim().length < 2) return setError('Captain name must be at least 2 characters');
    setBusy(true);
    try {
      await api(`/tournaments/${tournamentId}/teams`, {
        method: 'POST',
        body: {
          name: form.name.trim(), captain_name: form.captain_name.trim(),
          captain_email: form.captain_email.trim(), members: parseMembers(form.members),
        },
      });
      setOk(`"${form.name.trim()}" was registered.`);
      setForm(EMPTY);
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBox>{error}</ErrorBox>
      {ok && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">{ok}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Team name" required maxLength={100} placeholder="e.g. Red Lions" value={form.name} onChange={set('name')} />
        <Field label="Captain name" required maxLength={100} placeholder="Captain's full name" value={form.captain_name} onChange={set('captain_name')} />
      </div>
      <Field label="Captain email (optional)" type="email" placeholder="captain@example.com" value={form.captain_email} onChange={set('captain_email')} />
      <TextArea label="Members (optional)" rows={2} placeholder="One name per line, or separated by commas" value={form.members} onChange={set('members')} />
      <PrimaryButton busy={busy} type="submit">Register team</PrimaryButton>
    </form>
  );
}
