import { useState } from 'react';
import { Field, TextArea, Select, PrimaryButton, ErrorBox } from './ui';

const CATEGORIES = ['Football', 'Cricket', 'Basketball', 'Badminton', 'Esports', 'Chess', 'Other'];

// Used by Create Tournament and Edit Tournament.
// minTeams: the number of teams already registered (capacity cannot go below it).
export default function TournamentForm({ initial, onSubmit, submitLabel, minTeams = 2 }) {
  const [form, setForm] = useState({
    name: initial.name, category: initial.category, description: initial.description || '',
    reg_start: initial.reg_start, reg_end: initial.reg_end, max_teams: String(initial.max_teams), status: initial.status,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const check = () => {
    const n = Number(form.max_teams);
    if (form.name.trim().length < 3) return 'Tournament name must be at least 3 characters';
    if (form.category.trim().length < 2) return 'Please enter a category (for example Football)';
    if (!form.reg_start || !form.reg_end) return 'Please choose both registration dates';
    if (form.reg_end < form.reg_start) return 'Registration end date cannot be before the start date';
    if (!Number.isInteger(n) || n < 2 || n > 64) return 'Maximum teams must be a whole number from 2 to 64';
    if (n < minTeams) return `Maximum teams cannot be lower than the ${minTeams} teams already registered`;
    return '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = check();
    if (problem) return setError(problem);
    setError(''); setBusy(true);
    try {
      await onSubmit({ ...form, name: form.name.trim(), category: form.category.trim(), description: form.description.trim(), max_teams: Number(form.max_teams) });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <ErrorBox>{error}</ErrorBox>
      <Field label="Tournament name" required maxLength={150} placeholder="e.g. Inter-College Football Cup" value={form.name} onChange={set('name')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Category" required maxLength={60} list="th-categories" placeholder="Football" value={form.category} onChange={set('category')} />
        <datalist id="th-categories">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Maximum teams" type="number" required min={Math.max(2, minTeams)} max={64} value={form.max_teams} onChange={set('max_teams')} hint="From 2 to 64. Odd numbers are fine: BYEs are added automatically." />
      </div>
      <TextArea label="Description (optional)" rows={3} maxLength={2000} placeholder="A short description for organisers and teams" value={form.description} onChange={set('description')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Registration opens" type="date" required value={form.reg_start} onChange={set('reg_start')} />
        <Field label="Registration closes" type="date" required min={form.reg_start} value={form.reg_end} onChange={set('reg_end')} />
      </div>
      <Select label="Status" value={form.status} onChange={set('status')} hint="Ongoing and Completed are set automatically when the bracket is generated and the final is played.">
        <option value="upcoming">Upcoming (not accepting teams yet)</option>
        <option value="registration_open">Registration open</option>
      </Select>
      <PrimaryButton busy={busy} type="submit">{submitLabel}</PrimaryButton>
    </form>
  );
}
