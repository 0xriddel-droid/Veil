"use client";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { projects } from "../projects";

export default function ExplorePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const mono = { fontFamily: "'JetBrains Mono', monospace" };
  const sans = { fontFamily: "'Inter', sans-serif" };

  const filters = ["All", "DeFi", "NFT", "Gaming", "Infra", "DAO"];

  const filtered = projects.filter((p) => {
    const matchesFilter = activeFilter === "All" || p.category === activeFilter;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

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

      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 32px 40px" }}>
        <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "16px" }}>Directory</div>
        <h1 style={{ ...sans, fontSize: "56px", fontWeight: 600, letterSpacing: "-0.03em", lineHeight: "1", margin: 0 }}>Explore Projects</h1>
        <p style={{ ...sans, fontSize: "16px", color: "#858585", marginTop: "16px", maxWidth: "520px", lineHeight: "1.5" }}>Browse verified projects running private proposals on VEIL.</p>
      </section>

      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 32px 40px" }}>
        <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap", paddingBottom: "32px", borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}>
          <input type="text" placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...sans, flex: 1, minWidth: "240px", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "12px 20px", color: "#FFFFFF", fontSize: "14px", outline: "none" }} />
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {filters.map((f) => (
              <button key={f} onClick={() => setActiveFilter(f)} onMouseEnter={(e) => { if (activeFilter !== f) { e.currentTarget.style.color = "#FFFFFF"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)"; } }} onMouseLeave={(e) => { if (activeFilter !== f) { e.currentTarget.style.color = "#858585"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)"; } }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: activeFilter === f ? "#0B0B0B" : "#858585", backgroundColor: activeFilter === f ? "#FFFFFF" : "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, transition: "all 0.2s" }}>{f}</button>
            ))}
          </div>
        </div>
      </section>

      <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 32px 80px" }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#4A4A4A", ...mono, fontSize: "13px", letterSpacing: "0.1em", textTransform: "uppercase" }}>No projects found</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
            {filtered.map((p, i) => (
              <div
                key={i}
                onClick={() => router.push(`/explore/${p.slug}`)}
                style={{ border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", padding: "28px", display: "flex", flexDirection: "column", gap: "20px", backgroundColor: "#0F0F0F", transition: "border-color 0.2s", cursor: "pointer" }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.2)")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "8px", backgroundColor: "#1A1A1A", border: "1px solid rgba(255, 255, 255, 0.08)", display: "flex", alignItems: "center", justifyContent: "center", ...mono, fontSize: "14px", fontWeight: 500 }}>{p.name.charAt(0)}</div>
                  <div style={{ ...mono, fontSize: "10px", letterSpacing: "0.1em", color: "#858585", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "4px 10px", textTransform: "uppercase" }}>{p.category}</div>
                </div>

                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <h3 style={{ ...sans, fontSize: "18px", fontWeight: 500, letterSpacing: "-0.01em", margin: 0 }}>{p.name}</h3>
                    {p.verified && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="7" cy="7" r="7" fill="#CC6437" />
                        <path d="M4 7L6 9L10 5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <p style={{ ...sans, fontSize: "13px", color: "#858585", lineHeight: "1.5", margin: 0 }}>{p.desc}</p>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "16px", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
                  <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.1em", textTransform: "uppercase" }}>{p.proposals} Proposals</div>
                  <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#FFFFFF", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "6px 14px", textTransform: "uppercase" }}>View</div>
                </div>
              </div>
            ))}
          </div>
        )}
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