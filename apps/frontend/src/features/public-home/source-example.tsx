'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import styles from '@/app/(public)/landing.module.css';

const examples = [
  {
    label: 'Sessions',
    question: 'How does the API reject expired sessions?',
    answer:
      'The API checks the user and session in one query. It rejects the request if the session has been revoked or its expiry time has passed.',
    file: 'modules/identity/strategies/jwt.strategy.ts',
    line: 37,
    code: [
      'sessions: {',
      '  some: {',
      '    id: payload.sessionId,',
      '    revokedAt: null,',
      '    expiresAt: { gt: new Date() },',
      '  },',
      '},',
    ],
    highlight: 4,
  },
  {
    label: 'Sign-up',
    question: 'Does registration require email verification?',
    answer:
      'No. The registration handler calls the welcome email service and returns a signed-in session without waiting for a confirmation link.',
    file: 'modules/identity/identity.service.ts',
    line: 74,
    code: [
      'await this.emailService.sendWelcomeEmail(',
      '  user.email,',
      '  user.displayName ?? user.email,',
      ');',
      'return this.createAuthResponse(user, context);',
    ],
    highlight: 4,
  },
  {
    label: 'CORS',
    question: 'How long can browsers cache a preflight?',
    answer:
      'The API sets a 600-second limit on CORS preflight caching. A browser can reuse a successful check for up to ten minutes.',
    file: 'main.ts',
    line: 77,
    code: [
      'app.enableCors({',
      '  maxAge: 600,',
      '  origin: corsOrigin,',
      '  credentials: corsCredentials,',
    ],
    highlight: 1,
  },
];
export function WorkspaceLink() {
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  return (
    <Link className={styles.primary} href={signedIn ? '/workspaces' : '/register'}>
      {signedIn ? 'Open Workspace' : 'Get Started Free'} <span aria-hidden="true">→</span>
    </Link>
  );
}

export function SourceExample() {
  const [selected, select] = useState(0);
  const example = examples[selected];
  return (
    <div className={styles.preview}>
      <div className={styles.bar}>
        <span>
          <b aria-hidden="true">⑂</b> AI-Digital-Twin-Platform
        </span>
        <small>Example</small>
      </div>
      <div className={styles.inner}>
        <div className={styles.choices} role="group" aria-label="Explore example questions">
          {examples.map(({ label }, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected === i}
              onClick={() => select(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h3>{example.question}</h3>
          <div className={styles.response}>
            <span aria-hidden="true">✦</span>
            <p>{example.answer}</p>
          </div>
          <div className={styles.code}>
            <a
              href={`https://github.com/Sangram10c/AI-Digital-Twin-Platform/blob/53b28ba4ddb57e07d98469944bfe7f5d05ff6de1/apps/backend/src/${example.file}#L${example.line}-L${example.line + example.code.length - 1}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>
                <b>TS</b> {example.file.split('/').pop()}
              </span>
              <span>GitHub ↗</span>
            </a>
            <pre>
              <code>
                {example.code.map((line, index) => (
                  <span
                    key={index}
                    className={index === example.highlight ? styles.highlight : undefined}
                  >
                    <i aria-hidden="true">{example.line + index}</i>
                    {line}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
