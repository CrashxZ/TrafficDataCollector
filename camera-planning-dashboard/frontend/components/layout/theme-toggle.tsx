"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("dashboard-theme");
    if (stored === "light") {
      setDark(false);
    } else if (stored === "dark") {
      setDark(true);
    } else {
      setDark(window.matchMedia("(prefers-color-scheme: dark)").matches);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle("dark", dark);
    window.localStorage.setItem("dashboard-theme", dark ? "dark" : "light");
  }, [dark, ready]);

  return (
    <button className="button-subtle" onClick={() => setDark((value) => !value)} type="button">
      {dark ? "Light mode" : "Dark mode"}
    </button>
  );
}
