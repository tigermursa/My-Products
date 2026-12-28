import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Root error boundary — a crashed render shows a recoverable fallback. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[ui] Render error:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="max-w-md rounded-3xl border border-rose-400/20 bg-surface p-8 text-center">
          <h1 className="font-display text-xl font-bold text-white">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-white/55">
            Your vault is safe — this is just a display problem. Reload the page
            to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#04120c] transition hover:bg-emerald-400"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
