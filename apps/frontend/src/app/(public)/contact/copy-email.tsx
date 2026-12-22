'use client';

import { useState } from 'react';

export function CopyEmail({ email }: { email: string }) {
  const [label, setLabel] = useState('Copy email');

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setLabel('Copied!');
    } catch {
      setLabel('Select the address to copy it');
    }
  }

  return (
    <button
      type="button"
      className="cursor-pointer rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
      onClick={copy}
      onBlur={() => setLabel('Copy email')}
      aria-live="polite"
    >
      {label}
    </button>
  );
}
