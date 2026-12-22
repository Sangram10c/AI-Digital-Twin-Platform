import Link from 'next/link';
import { TwinOrbit } from '@/components/ui/twin-orbit';
import { SourceExample, WorkspaceLink } from '@/features/public-home/source-example';
import styles from './landing.module.css';

export const metadata = {
  title: 'Explore your GitHub codebase',
  description:
    'Search code, commits and pull requests, ask questions in a shared workspace and follow answers back to GitHub.',
};

const steps = [
  [
    'Connect GitHub',
    'Choose a repository and branch to sync. Check indexing progress in your workspace before asking about a recent change.',
    '/integrations',
    'View integrations',
  ],
  [
    'Find the right code',
    'Search for a function by name or describe a behavior in plain language. Hybrid search combines keyword and semantic matches.',
    '/architecture',
    'Explore retrieval',
  ],
  [
    'Check the answer',
    'Ask a follow-up in AI Chat. Open linked files and compare commits in the timeline to see how the implementation changed.',
    '/docs',
    'Read the guide',
  ],
];

export default function LandingPage() {
  return (
    <div className={'home-stack ' + styles.home}>
      <section className={styles.hero}>
        <div className={styles.copy}>
          <div className={styles.eyebrow}>GitHub repository intelligence</div>
          <h1>
            Ask your codebase.
            <br />
            <span>Trace the answer.</span>
          </h1>
          <p>
            Search code, commits and pull requests in one workspace. Ask how a feature works, then
            open the files behind the answer.
          </p>
          <div className={styles.actions}>
            <WorkspaceLink />
            <Link className={styles.secondary} href="#how-it-works">
              How it works <span aria-hidden="true">↓</span>
            </Link>
          </div>
        </div>
        <div className={styles.stage}>
          <div className={styles.orbit}>
            <TwinOrbit />
          </div>
          <SourceExample />
        </div>
      </section>
      <section className={styles.process} id="how-it-works">
        <div className={styles.eyebrow}>How it works</div>
        <h2>From repository to first answer</h2>
        <div className={styles.steps}>
          {steps.map(([title, description, href, link], index) => (
            <article key={href}>
              <svg viewBox="0 0 160 46" width="160" height="46" fill="none" aria-hidden="true">
                <path
                  d={
                    [
                      'M6 32H50C72 32 68 12 90 12H150 M50 32H120',
                      'M6 12H48C72 12 68 24 92 24H150 M6 36H48C72 36 68 24 92 24',
                      'M6 24H55C78 24 73 12 96 12H150 M55 24C78 24 73 36 96 36H130',
                    ][index]
                  }
                  stroke="currentColor"
                  strokeWidth="2"
                />
                {[
                  [
                    [14, 32],
                    [50, 32],
                    [90, 12],
                    [120, 32],
                  ],
                  [
                    [22, 12],
                    [44, 36],
                    [92, 24],
                    [144, 24],
                  ],
                  [
                    [12, 24],
                    [55, 24],
                    [110, 12],
                    [130, 36],
                  ],
                ][index].map(([x, y]) => (
                  <circle
                    key={x}
                    cx={x}
                    cy={y}
                    r="5"
                    fill="var(--surface)"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                ))}
              </svg>
              <h3>{title}</h3>
              <p>{description}</p>
              <Link href={href}>{link} →</Link>
            </article>
          ))}
        </div>
      </section>
      <section className={styles.providers}>
        <div>
          <div className={styles.eyebrow}>Workspace settings</div>
          <h2>11 AI providers, one workspace</h2>
          <p>
            Connect your own API key or use a provider configured by your team. The selected
            provider receives your question and relevant project context. API charges may apply.
          </p>
          <Link href="/security">Review data security →</Link>
        </div>
        <ul>
          {[
            'Gemini',
            'OpenAI',
            'Claude',
            'Groq',
            'OpenRouter',
            'Hugging Face',
            'Cloudflare',
            'Grok',
            'DeepSeek',
            'Mistral',
            'Ollama',
          ].map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </section>
      <section className={styles.end}>
        <h2>What would you ask your repository?</h2>
        <WorkspaceLink />
      </section>
    </div>
  );
}
