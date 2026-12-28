"use client";

import { useState } from "react";

export function CopyButton({ text }: { text: string }) {
  const [said, setSaid] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid("Copied");
    } catch {
      // No clipboard on a page served without TLS, or the browser refused.
      setSaid("Not copied: select the text above.");
    }
    setTimeout(() => setSaid(""), 4000);
  };
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={copy}
        className="min-h-11 rounded-full bg-blue-600 px-6 text-sm text-white hover:opacity-90"
      >
        Copy prompt
      </button>
      <p aria-live="polite" className="text-sm">
        {said}
      </p>
    </div>
  );
}
