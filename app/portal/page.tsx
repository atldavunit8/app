import EdusolsLogin from "./EdusolsLogin";

export const metadata = { title: "Portal — DAV Unit-VIII" };

export default function PortalPage() {
  return (
    <main className="flex flex-1 flex-col items-center gap-6 bg-zinc-50 px-4 py-10 font-sans dark:bg-black">
      <h1 className="text-2xl font-bold">Parent / Student / Teacher Portal</h1>
      <p className="max-w-xl text-center text-sm text-zinc-600 dark:text-zinc-400">
        Fees, report cards, attendance and timetable stay in Edusols and are
        shown here read-only through the bridge (lib/edusols). Notices arrive
        natively in this app — no WhatsApp needed.
      </p>
      <EdusolsLogin />
    </main>
  );
}
