import { Component } from 'react';

// If one page crashes, show a message here instead of a blank screen. The menu keeps working.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error('Page error:', error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6">
        <p className="text-lg font-semibold text-red-300">This page hit a problem</p>
        <p className="mt-1 text-sm text-slate-300">Try another page from the menu, or reload. If it keeps happening, send this message to your developer:</p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-black/30 p-3 text-xs text-red-200">{String(this.state.error?.message || this.state.error)}</pre>
        <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-white/10 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/20">Reload page</button>
      </div>
    );
  }
}
