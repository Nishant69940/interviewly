"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function TopicCompleteButton({
  topicId,
  initialCompleted,
}: {
  topicId: string;
  initialCompleted: boolean;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const next = !completed;
    try {
      const res = await fetch("/api/topics/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId, completed: next }),
      });
      if (res.ok) {
        setCompleted(next);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={`px-5 py-2.5 rounded-full text-[13.5px] font-medium cursor-pointer transition-all ${
        completed ? "chip-editorial-active" : "btn-editorial-secondary"
      }`}
    >
      {completed ? "✓ Marked as read" : "Mark as read"}
    </button>
  );
}
