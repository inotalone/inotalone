"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="border border-line bg-card p-6">
      <p>Что-то пошло не так. / Something went wrong.</p>
      <button type="button" onClick={reset} className="mt-4 inline-flex min-h-12 items-center border border-line px-4">
        Retry
      </button>
    </div>
  );
}
