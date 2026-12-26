"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type LessonDraft = { title: string; body: string };

export function CourseForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [lessons, setLessons] = useState<LessonDraft[]>([{ title: "", body: "" }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/courses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          lessons: lessons.filter((lesson) => lesson.title.trim()),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save course");
      router.push("/dev");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save course");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Course name</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} required className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          className="field min-h-24"
        />
      </label>
      {lessons.map((lesson, index) => (
        <section key={index} className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Lesson {index + 1}</span>
            <input
              value={lesson.title}
              onChange={(event) =>
                setLessons((current) =>
                  current.map((item, i) => (i === index ? { ...item, title: event.target.value } : item)),
                )
              }
              className="field"
            />
          </label>
          <label className="mt-3 block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Lesson notes</span>
            <textarea
              value={lesson.body}
              onChange={(event) =>
                setLessons((current) =>
                  current.map((item, i) => (i === index ? { ...item, body: event.target.value } : item)),
                )
              }
              rows={3}
              className="field"
            />
          </label>
        </section>
      ))}
      <button
        type="button"
        onClick={() => setLessons((current) => [...current, { title: "", body: "" }])}
        className="w-full rounded-2xl border border-[var(--line)] px-4 py-3 text-sm font-semibold"
      >
        Add lesson
      </button>
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-2xl bg-[var(--accent)] px-4 py-3.5 text-base font-semibold text-[#1a1408] disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save course"}
      </button>
    </form>
  );
}
