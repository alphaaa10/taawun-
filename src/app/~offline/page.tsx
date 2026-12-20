import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="app-bg min-h-dvh flex items-center justify-center p-6">
      <div className="w-full max-w-[420px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--mint)]">
          <svg
            viewBox="0 20 200 110"
            className="h-9 w-12"
            aria-hidden="true"
          >
            <polygon
              points="50,110 56.7,85 75,66.7 100,60 125,66.7 143.3,85 150,110"
              fill="#35603F"
            />
            <rect x="46" y="110" width="108" height="7" rx="3" fill="#25452E" />
            <circle cx="100" cy="33" r="6" fill="#D8B982" />
            <circle cx="102.5" cy="32" r="5" fill="#DDF1EA" />
          </svg>
        </div>
        <h1 className="text-[20px] font-semibold text-[var(--ink)]">
          You’re offline
        </h1>
        <p className="mt-2 text-[14px] text-[var(--ink-2)]">
          Showing what we saved. Prayer times, Qibla, and recently viewed
          listings still work on your device.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Link
            href="/masjid"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--indigo)] px-4 text-[15px] font-medium text-white hover:bg-[var(--indigo-hover)]"
          >
            Open Prayer Times
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[15px] font-medium text-[var(--ink)]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
