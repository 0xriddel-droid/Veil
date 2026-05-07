"use client";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import { projects } from "../../projects";

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;
  const [following, setFollowing] = useState(false);

  const mono = { fontFamily: "'JetBrains Mono', monospace" };
  const sans = { fontFamily: "'Inter', sans-serif" };

  const project = projects.find((p) => p.slug === slug);

  if (!project) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#0B0B0B", color: "#FFFFFF", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", padding: "32px", textAlign: "center" }}>
        <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>Not Found</div>
        <h1 style={{ ...sans, fontSize: "32px", fontWeight: 600, margin: 0 }}>Project does not exist</h1>
        <button onClick={() => router.push("/explore")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#0B0B0B", backgroundColor: "#FFFFFF", border: "none", borderRadius: "999px", padding: "12px 24px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, marginTop: "16px" }}>Back to Explore</button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#0B0B0B", color: "#FFFFFF" }}>

      <nav style={{ position: "sticky", top: 0, zIndex: 50, backgroundColor: "rgba(11, 11, 11, 0.8)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div onClick={() => router.push("/")} style={{ ...mono, fontSize: "16px", fontWeight: 500, letterSpacing: "0.3em", cursor: "pointer" }}>VEIL</div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button onClick={() => router.push("/proposals")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>Proposals</button>
            <button onClick={() => router.push("/explore")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#FFFFFF", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase" }}>Explore</button>
            <button onClick={() => router.push("/profile")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>Profile</button>
            <div style={{ marginLeft: "16px" }}><WalletMultiButton /></div>
          </div>
        </div>
      </nav>

      {/* Back link */}
      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 32px 0" }}>
        <button onClick={() => router.push("/explore")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: 0, cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>← Back to Explore</button>
      </section>

      {/* Project Header */}
      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 32px 60px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "24px" }}>
          <div style={{ display: "flex", gap: "24px", alignItems: "flex-start" }}>
            <div style={{ width: "80px", height: "80px", borderRadius: "10px", backgroundColor: "#141414", border: "1px solid rgba(255, 255, 255, 0.08)", display: "flex", alignItems: "center", justifyContent: "center", ...mono, fontSize: "28px", fontWeight: 500, flexShrink: 0 }}>{project.name.charAt(0)}</div>
            <div>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "12px" }}>{project.category}</div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <h1 style={{ ...sans, fontSize: "44px", fontWeight: 600, letterSpacing: "-0.03em", margin: 0, lineHeight: "1" }}>{project.name}</h1>
                {project.verified && (
                  <svg width="20" height="20" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="7" cy="7" r="7" fill="#CC6437" />
                    <path d="M4 7L6 9L10 5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            </div>
          </div>

          <button onClick={() => setFollowing(!following)} onMouseEnter={(e) => { if (!following) e.currentTarget.style.backgroundColor = "#E5E5E5"; }} onMouseLeave={(e) => { if (!following) e.currentTarget.style.backgroundColor = "#FFFFFF"; }} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: following ? "#858585" : "#0B0B0B", backgroundColor: following ? "transparent" : "#FFFFFF", border: following ? "1px solid rgba(255, 255, 255, 0.15)" : "none", borderRadius: "999px", padding: "12px 24px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, transition: "all 0.2s" }}>
            {following ? "Following" : "Follow"}
          </button>
        </div>
      </section>

      {/* About */}
      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 32px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "60px", alignItems: "start" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>01 — About</div>
          <div>
            <p style={{ ...sans, fontSize: "20px", color: "#FFFFFF", lineHeight: "1.5", margin: 0, fontWeight: 400, letterSpacing: "-0.01em" }}>{project.longDesc}</p>
          </div>
        </div>
      </section>

      {/* Links */}
      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 32px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "60px", alignItems: "start" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>02 — Links</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s", cursor: "pointer" }}>
              <div>
                <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#4A4A4A", textTransform: "uppercase", marginBottom: "4px" }}>X (Twitter)</div>
                <div style={{ ...sans, fontSize: "14px", fontWeight: 500 }}>{project.twitter}</div>
              </div>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", textTransform: "uppercase" }}>Visit ↗</div>
            </div>

            <div onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s", cursor: "pointer" }}>
              <div>
                <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#4A4A4A", textTransform: "uppercase", marginBottom: "4px" }}>GitHub</div>
                <div style={{ ...sans, fontSize: "14px", fontWeight: 500 }}>{project.github}</div>
              </div>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", textTransform: "uppercase" }}>Visit ↗</div>
            </div>
          </div>
        </div>
      </section>

      {/* Proposals */}
      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 32px 80px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "60px", alignItems: "start" }}>
          <div>
            <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "8px" }}>03 — Proposals</div>
            <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.1em", textTransform: "uppercase" }}>{project.proposals} Total</div>
          </div>
          <div>
            {project.proposalList.length === 0 ? (
              <div style={{ padding: "40px", border: "1px dashed rgba(255, 255, 255, 0.1)", borderRadius: "10px", textAlign: "center" }}>
                <p style={{ ...sans, fontSize: "13px", color: "#858585", margin: 0 }}>No proposals to display yet.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {project.proposalList.map((p, i) => (
                  <div key={i} onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ ...sans, fontSize: "15px", fontWeight: 500, marginBottom: "4px" }}>{p.title}</div>
                      <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.05em" }}>{p.date}</div>
                    </div>
                    <div style={{ ...mono, fontSize: "10px", letterSpacing: "0.1em", color: p.status === "Live" ? "#CC6437" : "#858585", border: "1px solid", borderColor: p.status === "Live" ? "#CC6437" : "rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "4px 12px", textTransform: "uppercase" }}>{p.status}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "32px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
          <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.1em", textTransform: "uppercase" }}>© 2026 VEIL — Privacy on Solana</div>
          <div style={{ display: "flex", gap: "4px" }}>
            {["Twitter", "GitHub", "Docs", "Email"].map((s, i) => (
              <button key={i} onMouseEnter={(e) => { e.currentTarget.style.color = "#FFFFFF"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)"; }} onMouseLeave={(e) => { e.currentTarget.style.color = "#858585"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)"; }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "6px 14px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" }}>{s}</button>
            ))}
          </div>
        </div>
      </footer>

    </div>
  );
}