import { CopyEmail } from './copy-email';

export const metadata = {
  title: 'Contact Sangram Chougule',
  description:
    'Contact Sangram Chougule, the developer of AI Digital Twin, about feedback, integrations or collaboration.',
};

const email = 'chougulesangram3@gmail.com';
const profiles = [
  ['Portfolio', 'https://saangramcom.vercel.app'],
  ['GitHub', 'https://github.com/Sangram10c'],
  ['LinkedIn', 'https://www.linkedin.com/in/sangram-chougule-676143262/'],
];

export default function ContactPage() {
  return (
    <div className="mx-auto">
      <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <section>
          <p className="font-mono text-sm uppercase tracking-widest text-blue-400">Contact</p>
          <h1 className="mt-4 text-4xl tracking-tight sm:text-5xl">
            Talk to the developer of <span className="ai-gradient-text">AI Digital Twin</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
            Have a question about your workspace, an idea for an integration or a project in mind?
            Send me an email.
          </p>
          <a
            href={'mailto:' + email + '?subject=AI%20Digital%20Twin'}
            className="mt-7 inline-flex items-center gap-4 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-5 py-3 font-semibold text-[#fff] shadow-lg shadow-indigo-500/20 hover:brightness-110"
          >
            Email Sangram <span aria-hidden="true">↗</span>
          </a>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Reporting a bug? Include the page and the steps to reproduce it. Leave out passwords,
            API keys and private code.
          </p>
        </section>
        <section
          aria-label="Contact details"
          className="min-w-0 overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-indigo-500/10"
        >
          <div className="flex items-center gap-4 border-b border-border bg-linear-to-br from-blue-500/15 to-purple-500/10 p-6 sm:p-8">
            <span
              aria-hidden="true"
              className="grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-blue-600 to-indigo-600 text-xl font-bold text-[#fff]"
            >
              SC
            </span>
            <div>
              <h2 className="text-xl tracking-tight">Sangram Chougule</h2>
              <p className="mt-1 text-sm text-muted-foreground">Software Developer · Pune, India</p>
            </div>
          </div>
          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <h3 className="mb-1 text-sm text-muted-foreground">Email</h3>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a className="break-all font-medium hover:underline" href={'mailto:' + email}>
                  {email}
                </a>
                <CopyEmail email={email} />
              </div>
            </div>
            <div>
              <h3 className="mb-1 text-sm text-muted-foreground">Phone</h3>
              <a className="font-medium hover:underline" href="tel:+919766874976">
                +91 97668 74976
              </a>
            </div>
            <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">
              {profiles.map(([name, url]) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-blue-400 hover:underline"
                >
                  {name} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
