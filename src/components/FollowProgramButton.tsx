"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function FollowProgramButton({
  programId,
  following,
}: {
  programId: string;
  following: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/programs/${programId}/follow`, {
        method: following ? "DELETE" : "POST",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not update follow");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update follow");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={onClick} disabled={busy} className="btn-primary">
        {busy ? "Saving…" : following ? "Unfollow" : "Follow program"}
      </button>
      {error ? <p className="mt-2 text-sm text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
