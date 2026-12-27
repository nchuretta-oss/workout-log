"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CoachProfileForm({
  coachId,
  displayName,
  bio,
}: {
  coachId: string;
  displayName: string;
  bio: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(displayName);
  const [bioText, setBioText] = useState(bio);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/coaches/${coachId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ displayName: name, bio: bioText }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save profile");
      router.push(`/coaches/${coachId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} required className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Short bio</span>
        <textarea
          value={bioText}
          onChange={(event) => setBioText(event.target.value)}
          rows={4}
          className="field min-h-28"
        />
      </label>
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
