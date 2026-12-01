export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-electric-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3 text-2xl font-extrabold text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-electric-500 text-lg">🏆</span> TourneyHub
        </div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight text-white">Run knockout tournaments without the spreadsheets.</h2>
          <ul className="mt-6 space-y-3 text-slate-300">
            <li>✓ Register teams and enforce capacity</li>
            <li>✓ Brackets generated automatically, BYEs included</li>
            <li>✓ Enter scores and watch winners advance</li>
          </ul>
        </div>
        <p className="relative text-sm text-slate-500">Single-elimination, made simple.</p>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="fade-up w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 text-xl font-extrabold text-white lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-electric-500">🏆</span> TourneyHub
          </div>
          <h1 className="text-3xl font-bold text-white">{title}</h1>
          <p className="mb-8 mt-2 text-slate-400">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
