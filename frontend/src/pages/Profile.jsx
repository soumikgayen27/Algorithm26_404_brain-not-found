import { useAuth } from '../AuthContext';

export default function Profile() {
  const { user } = useAuth();
  const rows = [['Name', user.name], ['Email', user.email], ['Role', user.role]];
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Profile</h1>
      <div className="mt-6 max-w-lg rounded-2xl border border-white/10 bg-navy-900 p-6">
        <div className="mb-6 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-electric-400 to-electric-600 text-2xl font-bold text-white">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <dl className="space-y-4">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-white/5 pb-3 last:border-0">
              <dt className="text-sm text-slate-400">{k}</dt>
              <dd className="text-sm font-medium capitalize text-white">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
