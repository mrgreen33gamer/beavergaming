export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="t-body text-[var(--foreground)]">
          Beaver Gaming. Free in the browser.
        </p>
        <p className="t-caption text-[var(--muted)]">Essential cookies only. No ads.</p>
      </div>
    </footer>
  );
}
