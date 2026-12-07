"use client";
import { useState } from "react";
export default function Home() {
  const [dryRun, setDryRun] = useState(true);
  const [stopped, setStopped] = useState(false);
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <h1 style={{ color: "#d4af37" }}>Muneeb Web Studio Autopilot</h1>
      <div className="card">
        <h2>Aaj ka khulasa</h2>
        <p>DRY_RUN: {dryRun ? "ON (safe)" : "OFF (live)"}</p>
        <button className="btn btn-gold" onClick={() => setDryRun(!dryRun)}>
          DRY_RUN toggle
        </button>
      </div>
      <div className="card">
        <h2>Emergency STOP ALL</h2>
        <p>{stopped ? "ALL HALTED" : "running"}</p>
        <button className="btn btn-red" onClick={() => setStopped(true)}>STOP ALL</button>
      </div>
    </main>
  );
}
