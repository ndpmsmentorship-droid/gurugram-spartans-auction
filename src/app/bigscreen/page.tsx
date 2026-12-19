"use client";

import { useEffect, useState } from "react";

// The big screen's one link for the night (19 Dec 2026): it finds the hall's current internet address and opens the
// big screen there. If the hall's address ever changes, the big screen comes back here by itself and is sent on again.
export default function BigScreen() {
  const [msg, setMsg] = useState("Connecting to the hall…");
  useEffect(() => {
    const k = new URLSearchParams(location.search).get("k");
    if (!k) { setMsg("This link needs the screen key (?k=…)"); return; }
    let stop = false;
    const go = async () => {
      while (!stop) {
        try {
          const r = await fetch("/spartansscout/api/hall/screen", { cache: "no-store" });
          const j = (await r.json()) as { origin: string | null };
          if (j.origin) { location.replace(`${j.origin}/screen?k=${encodeURIComponent(k)}&home=${encodeURIComponent(location.href)}`); return; }
          setMsg("Waiting for the hall's internet link…");
        } catch { setMsg("Waiting for the hall…"); }
        await new Promise((res) => setTimeout(res, 2000));
      }
    };
    go();
    return () => { stop = true; };
  }, []);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#0b1020", color: "#cbd5e1", display: "grid", placeItems: "center", font: "600 18px system-ui", letterSpacing: ".08em" }}>
      {msg}
    </div>
  );
}
