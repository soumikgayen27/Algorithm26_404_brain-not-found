import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import AuthShell from '../components/AuthShell';
import { Field, PrimaryButton, ErrorBox } from '../components/ui';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Password must be at least 8 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try { await register(form.name, form.email, form.password); navigate('/dashboard'); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Start organising knockout tournaments in minutes.">
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Full name" required autoComplete="name" placeholder="Your name" value={form.name} onChange={set('name')} />
        <Field label="Email" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} />
        <Field label="Password" type="password" required autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={set('password')} />
        <Field label="Confirm password" type="password" required autoComplete="new-password" placeholder="Repeat your password" value={form.confirm} onChange={set('confirm')} />
        <PrimaryButton busy={busy} type="submit">Create account</PrimaryButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        Already registered? <Link to="/login" className="font-semibold text-electric-400 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
