import type { ReactNode } from 'react';
import { Logo } from '@/components/ui/logo';
import { TwinOrbit } from '@/components/ui/twin-orbit';
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-stage">
      <div className="auth-layout">
        <section className="auth-intro">
          <Logo size="md" priority />
          <TwinOrbit />
          <div className="hidden lg:block">
            <h2>Find the story behind your code.</h2>
            <p>Trace a change from a line of code to the commit and conversation that shaped it.</p>
          </div>
        </section>
        <div className="auth-form">{children}</div>
      </div>
    </main>
  );
}
