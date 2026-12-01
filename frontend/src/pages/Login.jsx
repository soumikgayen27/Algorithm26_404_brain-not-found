import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import AuthShell from '../components/AuthShell';
import { Field, PrimaryButton, ErrorBox } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await login(form.email, form.password); navigate('/dashboard'); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your tournaments.">
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Email" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} />
        <Field label="Password" type="password" required autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} />
        <PrimaryButton busy={busy} type="submit">Sign in</PrimaryButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        New here? <Link to="/register" className="font-semibold text-electric-400 hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}
