export const metadata = { title: "Admin — DAV Unit-VIII" };

const PHASE1 = [
  "Auth + roles (username/password, forced change, email reset), roster sync from Edusols exports",
  "Notice composer: targeting, scheduling, attachments, read/ack tracking, push",
  "Public CMS for davunit8.org pages (notices board, admissions, TCs, disclosures)",
  "Edusols spike: map post-login routes, add parsers + fixtures",
  "Capacitor android/ios packaging + store metadata",
];

export default function AdminPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-4 py-10 font-sans dark:bg-black">
      <div className="w-full max-w-2xl">
        <h1 className="text-2xl font-bold">Admin Console (scaffold)</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Principal / office / accounts / teachers. Notice creation is already
          exposed at <code>POST /api/notices</code> (in-memory scaffold store).
        </p>
        <h2 className="mt-6 font-semibold">Phase 1 build list</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
          {PHASE1.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-zinc-500">
          See <code>docs/edusols-login.md</code> and the repository README for the
          full plan, data model (prisma/schema.prisma) and cutover sequence.
        </p>
      </div>
    </main>
  );
}
