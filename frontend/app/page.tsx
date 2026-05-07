"use client";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const { publicKey } = useWallet();
  const router = useRouter();

  const mono = { fontFamily: "'JetBrains Mono', monospace" };
  const sans = { fontFamily: "'Inter', sans-serif" };

  const navButtonStyle = { ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase" as const, transition: "color 0.2s" };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#0B0B0B", color: "#FFFFFF" }}>

      <nav style={{ position: "sticky", top: 0, zIndex: 50, backgroundColor: "rgba(11, 11, 11, 0.8)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ ...mono, fontSize: "16px", fontWeight: 500, letterSpacing: "0.3em" }}>VEIL</div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button onClick={() => router.push("/proposals")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={navButtonStyle}>Proposals</button>
            <button onClick={() => router.push("/explore")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={navButtonStyle}>Explore</button>
            <button onClick={() => router.push("/profile")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={navButtonStyle}>Profile</button>
            <div style={{ marginLeft: "16px" }}><WalletMultiButton /></div>
          </div>
        </div>
      </nav>

      <section style={{ position: "relative", maxWidth: "1200px", margin: "0 auto", padding: "160px 32px 120px", textAlign: "center", overflow: "hidden" }}>

        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "900px", height: "900px", pointerEvents: "none", opacity: 0.08, zIndex: 0 }}>
          <svg viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
            <defs>
              <radialGradient id="veilGradient" cx="50%" cy="30%" r="60%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
            </defs>
            <path d="M 400 100 Q 300 150, 250 250 Q 200 380, 220 520 Q 240 640, 300 720 L 500 720 Q 560 640, 580 520 Q 600 380, 550 250 Q 500 150, 400 100 Z" fill="url(#veilGradient)" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.3" />
            <path d="M 320 200 Q 310 400, 340 700" stroke="#FFFFFF" strokeWidth="0.4" strokeOpacity="0.2" fill="none" />
            <path d="M 360 180 Q 350 400, 370 710" stroke="#FFFFFF" strokeWidth="0.4" strokeOpacity="0.2" fill="none" />
            <path d="M 400 170 Q 400 400, 400 720" stroke="#FFFFFF" strokeWidth="0.4" strokeOpacity="0.25" fill="none" />
            <path d="M 440 180 Q 450 400, 430 710" stroke="#FFFFFF" strokeWidth="0.4" strokeOpacity="0.2" fill="none" />
            <path d="M 480 200 Q 490 400, 460 700" stroke="#FFFFFF" strokeWidth="0.4" strokeOpacity="0.2" fill="none" />
            <path d="M 280 180 Q 400 130, 520 180" stroke="#FFFFFF" strokeWidth="0.6" strokeOpacity="0.3" fill="none" />
          </svg>
        </div>

        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ ...mono, display: "inline-block", fontSize: "11px", letterSpacing: "0.2em", color: "#858585", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "6px 14px", marginBottom: "48px", textTransform: "uppercase" }}>
            Private Voting on Solana
          </div>
          <h1 style={{ ...sans, fontSize: "96px", fontWeight: 600, letterSpacing: "-0.04em", lineHeight: "0.95", margin: 0 }}>
            Voting,<br />unseen.
          </h1>
          <p style={{ ...sans, fontSize: "18px", color: "#858585", maxWidth: "520px", margin: "40px auto 56px", lineHeight: "1.5" }}>
            Decisions without exposure. VEIL is a private voting platform where votes stay hidden until the proposal closes.
          </p>
          {!publicKey ? (
            <WalletMultiButton />
          ) : (
            <button onClick={() => router.push("/proposals")} onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#E5E5E5")} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#FFFFFF")} style={{ ...mono, fontSize: "13px", letterSpacing: "0.1em", color: "#0B0B0B", backgroundColor: "#FFFFFF", border: "none", borderRadius: "999px", padding: "14px 32px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, transition: "background-color 0.2s" }}>
              Enter the Platform
            </button>
          )}
        </div>
      </section>

      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 32px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "60px", alignItems: "start" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>01 — About</div>
          <div>
            <h2 style={{ ...sans, fontSize: "36px", fontWeight: 500, letterSpacing: "-0.02em", lineHeight: "1.2", margin: 0, maxWidth: "640px" }}>
              VEIL lets verified projects run proposals where votes stay hidden until voting closes — eliminating bandwagon effects, social pressure, and front-running.
            </h2>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 32px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "60px", alignItems: "start" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>02 — How it works</div>
          <div>
            {[
              { num: "01", title: "Project posts a proposal", desc: "Verified projects publish proposals to their community for binding or non-binding decisions." },
              { num: "02", title: "Holders vote in private", desc: "Each vote is encrypted on-chain. No one — not even the project — can see how anyone voted." },
              { num: "03", title: "Results reveal at close", desc: "Once voting ends, the final tally is decrypted and published. Individual votes stay private forever." },
            ].map((step, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "32px", padding: "32px 0", borderBottom: i < 2 ? "1px solid rgba(255, 255, 255, 0.06)" : "none" }}>
                <div style={{ ...mono, fontSize: "13px", color: "#4A4A4A" }}>{step.num}</div>
                <div>
                  <h3 style={{ ...sans, fontSize: "22px", fontWeight: 500, letterSpacing: "-0.01em", margin: "0 0 8px 0" }}>{step.title}</h3>
                  <p style={{ ...sans, fontSize: "15px", color: "#858585", lineHeight: "1.5", margin: 0, maxWidth: "520px" }}>{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 32px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "60px", alignItems: "start" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>03 — Who it's for</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px" }}>
            <div style={{ padding: "32px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s" }} onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.2)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")}>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#CC6437", textTransform: "uppercase", marginBottom: "16px" }}>For Projects</div>
              <h3 style={{ ...sans, fontSize: "22px", fontWeight: 500, letterSpacing: "-0.01em", margin: "0 0 12px 0" }}>Get honest signal from your community</h3>
              <p style={{ ...sans, fontSize: "14px", color: "#858585", lineHeight: "1.6", margin: 0 }}>Run proposals without dominant voices skewing outcomes. Verified projects only.</p>
            </div>
            <div style={{ padding: "32px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s" }} onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.2)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")}>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "16px" }}>For Voters</div>
              <h3 style={{ ...sans, fontSize: "22px", fontWeight: 500, letterSpacing: "-0.01em", margin: "0 0 12px 0" }}>Vote your conscience without exposure</h3>
              <p style={{ ...sans, fontSize: "14px", color: "#858585", lineHeight: "1.6", margin: 0 }}>Your vote is yours alone. No public ledger of how you voted, ever.</p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 32px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "24px" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>04 — Powered by</div>
          <div style={{ display: "flex", gap: "48px", alignItems: "center" }}>
            <div style={{ ...sans, fontSize: "20px", fontWeight: 500, color: "#FFFFFF" }}>Solana</div>
            <div style={{ width: "1px", height: "24px", backgroundColor: "rgba(255, 255, 255, 0.15)" }} />
            <div style={{ ...sans, fontSize: "20px", fontWeight: 500, color: "#FFFFFF" }}>Arcium</div>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid rgba(255, 255, 255, 0.06)", marginTop: "80px" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "48px 32px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "24px", marginBottom: "32px" }}>
            <div style={{ ...mono, fontSize: "16px", fontWeight: 500, letterSpacing: "0.3em" }}>VEIL</div>
            <div style={{ display: "flex", gap: "4px" }}>
              {["Twitter", "GitHub", "Docs", "Email"].map((s, i) => (
                <button key={i} onMouseEnter={(e) => { e.currentTarget.style.color = "#FFFFFF"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)"; }} onMouseLeave={(e) => { e.currentTarget.style.color = "#858585"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)"; }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "8px 18px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" }}>{s}</button>
              ))}
            </div>
          </div>
          <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.1em", textTransform: "uppercase" }}>© 2026 VEIL — Privacy on Solana</div>
        </div>
      </footer>

    </div>
  );
}