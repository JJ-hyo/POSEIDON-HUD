"use client";

import { useEffect, useState } from "react";
import { u } from "@/lib/format";

/** 3-2-1 카운트다운 후 출발 */
export default function CountdownScreen({ onDone }: { onDone: () => void }) {
  const [count, setCount] = useState(3);

  useEffect(() => {
    if (count === 0) {
      onDone();
      return;
    }
    const id = window.setTimeout(() => setCount((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [count, onDone]);

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span
        key={count}
        className="font-chakra font-bold text-hud-white"
        style={{ fontSize: u(96), textShadow: `0 0 ${u(8)} #cfff55` }}
      >
        {count > 0 ? count : "GO"}
      </span>
    </div>
  );
}
