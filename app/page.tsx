import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 font-sans dark:bg-black">
      <main className="mx-auto w-full max-w-4xl px-4 py-16">
        <p className="text-sm font-medium tracking-wide text-zinc-500 uppercase">
          DAV Public School, Unit-VIII, Bhubaneswar
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          One app for notices, fees, results &amp; school updates
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
          Official notices with push alerts — no more WhatsApp forwards.
          Edusols data (fees, attendance, report cards, timetable) shown here
          read-only; payments and entries stay in Edusols.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/portal"
            className="flex h-12 items-center rounded-full bg-foreground px-6 font-medium text-background"
          >
            Parent / Student / Teacher login
          </Link>
          <Link
            href="/admin"
            className="flex h-12 items-center rounded-full border border-zinc-300 px-6 font-medium dark:border-zinc-700"
          >
            Admin console
          </Link>
        </div>

        <section className="mt-14 grid gap-4 sm:grid-cols-3">
          {[
            ["Notices", "Targeted by class, section, house or staff — with read receipts and urgent acknowledgements."],
            ["Edusols bridge", "Login once with your Edusols username + captcha; school is fixed to Unit-VIII."],
            ["Public site", "Notice board, admissions, calendar, TCs, disclosures and gallery move here (CMS)."],
          ].map(([title, body]) => (
            <article
              key={title}
              className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{body}</p>
            </article>
          ))}
        </section>

        <p className="mt-10 text-sm text-zinc-500">
          Existing portals:{" "}
          <a className="underline" href="https://dav.edusols.com" target="_blank" rel="noreferrer">
            dav.edusols.com
          </a>{" "}
          ·{" "}
          <a className="underline" href="https://davunit8.org" target="_blank" rel="noreferrer">
            davunit8.org
          </a>
        </p>
      </main>
    </div>
  );
}
