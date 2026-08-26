interface Props {
  onGetStarted: () => void;
  onLogin: () => void;
}

const LogoMark = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 7 12 3 4 7l8 4 8-4Z" />
    <path d="m4 7 8 4v10L4 17V7Z" />
    <path d="M20 7v10l-8 4" />
  </svg>
);

const features = [
  {
    title: 'Warranties that count down',
    body: 'Enter coverage in years, months and days. Product Vault works out the exact expiry date and how much time is left.',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    title: 'Status at a glance',
    body: 'Every item glows by state — green while covered, amber when it is about to lapse, quiet red once it has expired.',
    icon: (
      <>
        <path d="M12 2a10 10 0 1 0 10 10" />
        <path d="M12 12 22 4" />
      </>
    ),
  },
  {
    title: 'How long you have owned it',
    body: 'A running badge shows exactly how long each thing has been yours — from “Today” to “3y 2m”.',
    icon: (
      <>
        <path d="M3 12a9 9 0 1 0 9-9" />
        <path d="M3 4v4h4" />
        <path d="M12 8v4l3 2" />
      </>
    ),
  },
  {
    title: 'Private to you',
    body: 'Sign in with an email and password. Your vault lives in your own database and only you can see it — no third parties.',
    icon: (
      <>
        <rect x="4" y="10" width="16" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
  },
  {
    title: 'Find anything instantly',
    body: 'Search filters your whole collection as you type, so the thing you are looking for is always a keystroke away.',
    icon: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </>
    ),
  },
  {
    title: 'In your pocket',
    body: 'Built to feel right on a phone as much as a laptop, so you can check a warranty while you are standing in the shop.',
    icon: (
      <>
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M11 18h2" />
      </>
    ),
  },
];

export default function Landing({ onGetStarted, onLogin }: Props) {
  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 sm:px-6 lg:px-8">
      {/* Nav */}
      <header className="flex items-center justify-between py-6">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300">
            <LogoMark />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Product Vault
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLogin}
            className="rounded-full px-4 py-2 text-sm font-medium text-white/70 transition hover:text-white"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15"
          >
            Get started
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
        <div className="animate-rise">
          <span className="eyebrow inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Never lose a warranty again
          </span>
          <h1 className="font-display mt-5 text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Remember everything
            <br />
            <span className="text-emerald-300">you own.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
            We buy so many things in daily life, then forget when the warranty
            ends or how long we have had them. Product Vault keeps every
            purchase in one place and tracks its warranty, guarantee and age for
            you — so you always know what is still covered.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-[#04120c] transition hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Create your free vault
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex items-center justify-center rounded-full border border-white/12 px-6 py-3 text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white"
            >
              I already have an account
            </button>
          </div>
          <p className="mt-4 text-xs text-white/35">
            Free to use · Email &amp; password · Your data stays yours
          </p>
        </div>

        {/* Hero visual — signature glow states */}
        <div className="animate-scale-in relative hidden lg:block" aria-hidden="true">
          <div className="glow-active absolute -left-2 top-4 w-64 rounded-2xl border border-emerald-400/30 bg-surface/90 p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="tabular rounded-full border border-white/15 bg-black/40 px-2 py-0.5 text-[0.7rem] font-semibold text-white">
                Owned 1y 3m
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[0.7rem] font-medium text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Warranty
              </span>
            </div>
            <p className="font-display mt-4 text-base font-semibold text-white">
              Espresso machine
            </p>
            <p className="tabular mt-1 text-lg font-bold text-emerald-300">$749.00</p>
            <p className="mt-1 text-xs text-emerald-300/80">1 year 4 months left</p>
          </div>

          <div className="glow-expiring absolute right-0 top-40 w-56 rounded-2xl border border-amber-400/30 bg-surface/90 p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="tabular rounded-full border border-white/15 bg-black/40 px-2 py-0.5 text-[0.7rem] font-semibold text-white">
                Owned 11m
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[0.7rem] font-medium text-amber-100">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Warranty
              </span>
            </div>
            <p className="font-display mt-4 text-base font-semibold text-white">
              Laptop
            </p>
            <p className="tabular mt-1 text-lg font-bold text-emerald-300">$1,299.00</p>
            <p className="mt-1 text-xs text-amber-300/90">Expires in 18 days</p>
          </div>

          <div className="absolute -bottom-2 left-6 w-52 rounded-2xl border border-rose-400/25 bg-surface/90 p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="tabular rounded-full border border-white/15 bg-black/40 px-2 py-0.5 text-[0.7rem] font-semibold text-white">
                Owned 3y
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-400/10 px-2.5 py-1 text-[0.7rem] font-medium text-rose-200">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                Warranty
              </span>
            </div>
            <p className="font-display mt-4 text-base font-semibold text-white">
              Smartphone
            </p>
            <p className="tabular mt-1 text-lg font-bold text-emerald-300">$899.00</p>
            <p className="mt-1 text-xs text-rose-300/90">Expired 2 months ago</p>
          </div>

          {/* spacer to give the absolutely-positioned cards height */}
          <div className="h-[26rem]" />
        </div>
      </section>

      {/* Features */}
      <section className="py-12 lg:py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Everything about your stuff, in one calm place
          </h2>
          <p className="mt-3 text-white/55">
            Add a product in seconds — with or without a photo — and Product
            Vault handles the dates, the countdowns and the reminders of what is
            still protected.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-white/10 bg-surface/60 p-5 transition hover:-translate-y-0.5 hover:border-white/20"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-300">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {feature.icon}
                </svg>
              </span>
              <h3 className="font-display mt-4 text-base font-semibold text-white">
                {feature.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/55">
                {feature.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="pb-16">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-500/10 via-surface to-surface p-8 text-center sm:p-12">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Start remembering what you own
          </h2>
          <p className="mx-auto mt-3 max-w-md text-white/60">
            Create your vault in under a minute and add your first product.
          </p>
          <button
            type="button"
            onClick={onGetStarted}
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-[#04120c] transition hover:-translate-y-0.5 hover:bg-emerald-400"
          >
            Create your free vault
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </section>

      <footer className="border-t border-white/5 py-6 text-center text-xs text-white/30">
        Product Vault — keep track of your warranties, guarantees and everything you own.
      </footer>
    </div>
  );
}
