export default function Placeholder({ title, phase }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">{title}</h1>
      <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-navy-900/50 p-10 text-center text-slate-400">
        This page is built in {phase}. The backend for it is already working.
      </div>
    </div>
  );
}
