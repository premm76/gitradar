import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Stars } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";
import "./App.css";

const ACCENTS = ["#8b5cf6", "#22d3ee", "#fb7185", "#a3e635", "#fbbf24"];
const LANGUAGE_COLORS = {
  JavaScript: "#f7df1e", Python: "#60a5fa", TypeScript: "#3178c6", HTML: "#f97316",
  CSS: "#a78bfa", Java: "#f59e0b", "C++": "#fb7185", Ruby: "#e11d48", Go: "#22d3ee", Rust: "#fdba74",
};

function Orbit({ radius, tube, color, speed, rotation = [0, 0, 0] }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speed;
    if (!ref.current) return;
    ref.current.rotation.x = rotation[0] + Math.sin(t * 0.65) * 0.24;
    ref.current.rotation.y = rotation[1] + t;
    ref.current.rotation.z = rotation[2] + Math.cos(t * 0.8) * 0.18;
  });
  return (
    <mesh ref={ref}>
      <torusGeometry args={[radius, tube, 18, 160]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.4} roughness={0.2} metalness={0.8} />
    </mesh>
  );
}

function RadarCore() {
  const group = useRef();
  const core = useRef();
  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, pointer.x * 0.45, 0.045);
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -pointer.y * 0.28, 0.045);
    }
    if (core.current) core.current.rotation.z = t * 0.16;
  });
  return (
    <group ref={group}>
      <Float speed={2.2} rotationIntensity={0.45} floatIntensity={0.7}>
        <mesh ref={core}>
          <icosahedronGeometry args={[1.42, 18]} />
          <MeshDistortMaterial color="#32137a" emissive="#7c3aed" emissiveIntensity={1.4} distort={0.42} speed={2.6} roughness={0.08} metalness={0.9} />
        </mesh>
        <mesh scale={1.14}>
          <icosahedronGeometry args={[1.42, 3]} />
          <meshBasicMaterial color="#a78bfa" wireframe transparent opacity={0.2} />
        </mesh>
        <Orbit radius={2.08} tube={0.025} color="#8b5cf6" speed={0.2} rotation={[0.35, 0.1, 0.18]} />
        <Orbit radius={2.48} tube={0.018} color="#22d3ee" speed={-0.15} rotation={[1.2, 0.3, 0.42]} />
        <Orbit radius={2.82} tube={0.014} color="#fb7185" speed={0.11} rotation={[0.6, 0.8, 1.1]} />
      </Float>
    </group>
  );
}

function Particle({ position, color, scale = 1 }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 1.4 + position[0]) * 0.3;
    ref.current.rotation.x += 0.006;
    ref.current.rotation.y += 0.01;
  });
  return (
    <mesh ref={ref} position={position} scale={scale}>
      <octahedronGeometry args={[0.18, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} wireframe />
    </mesh>
  );
}

function RadarScene() {
  return (
    <Canvas className="radar-canvas" camera={{ position: [0, 0, 7], fov: 56 }} dpr={[1, 1.8]}>
      <ambientLight intensity={0.35} />
      <pointLight position={[4, 5, 4]} intensity={25} color="#8b5cf6" />
      <pointLight position={[-5, -2, 2]} intensity={18} color="#22d3ee" />
      <pointLight position={[3, -4, -2]} intensity={14} color="#fb7185" />
      <Stars radius={80} depth={50} count={4000} factor={3} saturation={0.7} fade speed={0.6} />
      <Suspense fallback={null}>
        <RadarCore />
        <Particle position={[-4, 2, -1]} color="#22d3ee" scale={1.3} />
        <Particle position={[4.2, 1.4, -2]} color="#fb7185" />
        <Particle position={[-3.6, -2.2, -2]} color="#a3e635" scale={0.8} />
        <Particle position={[3.4, -2.4, -1]} color="#fbbf24" scale={1.2} />
      </Suspense>
    </Canvas>
  );
}

function TiltCard({ children, className = "", style = {}, accent = "#8b5cf6", delay = 0 }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const onMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTilt({
      x: ((event.clientY - rect.top) / rect.height - 0.5) * -12,
      y: ((event.clientX - rect.left) / rect.width - 0.5) * 12,
    });
  };
  return (
    <motion.div
      className={`glass-card tilt-card ${className}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.55, type: "spring", bounce: 0.18 }}
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{ ...style, "--accent": accent, "--rx": `${tilt.x}deg`, "--ry": `${tilt.y}deg` }}
    >
      {children}
    </motion.div>
  );
}

function StatCard({ value, label, icon, accent, delay }) {
  return (
    <TiltCard className="stat-card" accent={accent} delay={delay}>
      <span className="stat-icon">{icon}</span>
      <strong style={{ color: accent }}>{value}</strong>
      <small>{label}</small>
    </TiltCard>
  );
}

function RingMeter({ value, max = 100, label, accent, delay = 0, active, onClick }) {
  const ratio = Math.min(value / max, 1);
  return (
    <button className={`ring-meter ${active ? "is-active" : ""}`} onClick={onClick} style={{ "--ratio": ratio, "--accent": accent, "--delay": `${delay}ms` }}>
      <div className="ring-meter__disc">
        <strong>{Math.round(value)}{max === 100 ? "%" : ""}</strong>
        <small>{label}</small>
      </div>
    </button>
  );
}

function ProfessionalReport({ report, error, loading }) {
  if (loading) return <p className="ai-loading"><i className="spinner" /> Building professional assessment...</p>;
  if (error) return <p className="report-placeholder">{error}</p>;
  if (!report) return <p className="report-placeholder">Waiting for intelligence layer.</p>;
  return (
    <div className="professional-report">
      <div className="report-score">
        <div><span>PROFILE SCORE</span><strong>{report.score}<small>/10</small></strong></div>
        <p>{report.summary}</p>
      </div>
      <div className="report-columns">
        <div><h4>CORE STRENGTHS</h4>{report.strengths.map((item) => <p key={item}><i>+</i>{item}</p>)}</div>
        <div><h4>PRIORITY ACTIONS</h4>{report.priorities.map((item) => <p key={item}><i>!</i>{item}</p>)}</div>
      </div>
      <div className="report-verdict"><span>RECRUITER NOTE</span><p>{report.verdict}</p></div>
    </div>
  );
}

function LanguageBar({ language, count, total, index }) {
  const accent = LANGUAGE_COLORS[language] || ACCENTS[index % ACCENTS.length];
  const percent = Math.round((count / Math.max(total, 1)) * 100);
  return (
    <div className="language-row">
      <div className="language-row__meta">
        <span><i style={{ background: accent, boxShadow: `0 0 12px ${accent}` }} />{language}</span>
        <em>{count} repos / {percent}%</em>
      </div>
      <div className="language-row__track">
        <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ delay: 0.2 + index * 0.1, duration: 0.9 }} style={{ background: accent, boxShadow: `0 0 18px ${accent}` }} />
      </div>
    </div>
  );
}

function RepoCard({ repo, index }) {
  const accent = ACCENTS[index % ACCENTS.length];
  return (
    <motion.a className="repo-card" href={repo.html_url} target="_blank" rel="noreferrer" style={{ "--accent": accent }} whileHover={{ x: 8, scale: 1.015 }}>
      <div>
        <strong>{repo.name}</strong>
        <p>{repo.description || "No description available"}</p>
      </div>
      <span>{repo.stargazers_count} STARS</span>
    </motion.a>
  );
}

export default function App() {
  const [username, setUsername] = useState("");
  const [profile, setProfile] = useState(null);
  const [repos, setRepos] = useState([]);
  const [stats, setStats] = useState(null);
  const [aiRating, setAiRating] = useState(null);
  const [aiError, setAiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeMetric, setActiveMetric] = useState("repos");
  const resultsRef = useRef();

  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get("user");
    if (preset) setUsername(preset);
  }, []);

  const analyse = async () => {
    const handle = username.trim();
    if (!handle || loading) return;
    setLoading(true);
    setError("");
    setProfile(null);
    setAiRating(null);
    setAiError("");
    setAiLoading(true);
    try {
      const response = await axios.get(`/api/analyse?username=${encodeURIComponent(handle)}`);
      setProfile(response.data.profile);
      setRepos(response.data.repos);
      setStats(response.data.stats);
      setAiRating(response.data.aiRating || null);
      setAiError(response.data.aiError || "");
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 260);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Scan failed. Please try again.");
    } finally {
      setAiLoading(false);
      setLoading(false);
    }
  };

  const topLanguages = useMemo(() => stats ? Object.entries(stats.languages).sort((a, b) => b[1] - a[1]).slice(0, 5) : [], [stats]);
  const topRepos = useMemo(() => [...repos].sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 5), [repos]);
  const metrics = stats ? {
    repos: { label: "Repository footprint", value: profile.public_repos, detail: `${profile.public_repos} public repositories detected`, note: profile.public_repos >= 12 ? "Strong portfolio breadth. Keep the best projects pinned and documented." : "Portfolio depth is still developing. Add 3-5 polished projects with clear documentation.", accent: "#22d3ee" },
    stars: { label: "Community validation", value: stats.totalStars, detail: `${stats.totalStars} stars across public work`, note: stats.totalStars >= 20 ? "Your work is attracting external validation. Highlight the projects creating that interest." : "Improve discoverability with focused README files, demos, and clear project positioning.", accent: "#fbbf24" },
    consistency: { label: "Shipping consistency", value: `${stats.consistency}%`, detail: `${stats.abandoned} dormant repositories detected`, note: stats.consistency >= 65 ? "Healthy shipping rhythm. Maintain regular, meaningful updates." : "The clearest growth opportunity is sustained project activity and visible iteration.", accent: "#a3e635" },
  } : {};
  const selectedMetric = metrics[activeMetric];

  return (
    <main className="app-shell">
      <section className="hero">
        <RadarScene />
        <div className="hero__veil" />
        <header className="topbar">
          <a className="brand" href="#top"><span>G</span> GITRADAR</a>
          <div className="live-pill"><i /> SYSTEM ONLINE</div>
        </header>
        <div className="hero__content" id="top">
          <motion.div className="eyebrow" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>GITHUB INTELLIGENCE / 01</motion.div>
          <motion.h1 initial={{ opacity: 0, scale: 0.86 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, type: "spring" }}>
            SCAN YOUR<br /><span>CODE SIGNAL</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
            Point the radar at any GitHub profile. Get the signal, the stats, and the AI verdict.
          </motion.p>
          <motion.div className="search-console" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <label><span>github.com/</span><input aria-label="GitHub username" value={username} onChange={(event) => setUsername(event.target.value)} onKeyDown={(event) => event.key === "Enter" && analyse()} placeholder="username" /></label>
            <motion.button onClick={analyse} disabled={loading} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              {loading ? <><i className="spinner" /> SCANNING</> : <>RUN SCAN <b>+</b></>}
            </motion.button>
          </motion.div>
          {error && <motion.div className="error-banner" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{error}</motion.div>}
        </div>
        <div className="hero__footer"><span>SCROLL TO EXPLORE</span><i /><span>MOVE CURSOR TO ORBIT</span></div>
      </section>

      <AnimatePresence>
        {profile && stats && (
          <motion.section ref={resultsRef} className="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="section-kicker">SCAN COMPLETE <span>/{profile.login}</span></div>
            <TiltCard className="profile-card" accent="#8b5cf6">
              <div className="profile-card__identity">
                <img src={profile.avatar_url} alt={`${profile.login} avatar`} />
                <div><small>DEVELOPER PROFILE</small><h2>{profile.name || profile.login}</h2><a href={profile.html_url} target="_blank" rel="noreferrer">@{profile.login}</a><p>{profile.bio || "No bio in this signal."}</p></div>
              </div>
              <div className="profile-card__rank"><span>RADAR RANK</span><strong>{stats.rank}</strong><small>{profile.followers} FOLLOWERS / {profile.following} FOLLOWING</small></div>
            </TiltCard>
            <div className="stats-grid">
              <StatCard value={profile.public_repos} label="PUBLIC REPOS" icon="01" accent="#22d3ee" delay={0.08} />
              <StatCard value={stats.totalStars} label="TOTAL STARS" icon="02" accent="#fbbf24" delay={0.16} />
              <StatCard value={`${stats.consistency}%`} label="CONSISTENCY" icon="03" accent="#a3e635" delay={0.24} />
              <StatCard value={stats.abandoned} label="DORMANT REPOS" icon="04" accent="#fb7185" delay={0.32} />
            </div>
            <div className="dashboard-grid">
              <TiltCard className="analytics-card" accent="#22d3ee" delay={0.2}>
                <h3><span>01</span> SIGNAL STRENGTH</h3>
                <div className="meters">
                  <RingMeter value={profile.public_repos} max={Math.max(profile.public_repos, 50)} label="REPOS" accent="#22d3ee" active={activeMetric === "repos"} onClick={() => setActiveMetric("repos")} />
                  <RingMeter value={stats.totalStars} max={Math.max(stats.totalStars, 20)} label="STARS" accent="#fbbf24" delay={120} active={activeMetric === "stars"} onClick={() => setActiveMetric("stars")} />
                  <RingMeter value={stats.consistency} label="CONSIST" accent="#a3e635" delay={240} active={activeMetric === "consistency"} onClick={() => setActiveMetric("consistency")} />
                </div>
                <AnimatePresence mode="wait">
                  <motion.div className="metric-insight" key={activeMetric} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                    <span style={{ color: selectedMetric.accent }}>{selectedMetric.label}</span>
                    <strong>{selectedMetric.value}</strong>
                    <small>{selectedMetric.detail}</small>
                    <p>{selectedMetric.note}</p>
                  </motion.div>
                </AnimatePresence>
              </TiltCard>
              <TiltCard className="ai-card" accent="#8b5cf6" delay={0.28}>
                <h3><span>02</span> PROFESSIONAL ASSESSMENT <em>AI ANALYSIS</em></h3>
                <ProfessionalReport report={aiRating} error={aiError} loading={aiLoading} />
              </TiltCard>
              <TiltCard className="language-card" accent="#a3e635" delay={0.36}>
                <h3><span>03</span> LANGUAGE SPECTRUM</h3>
                {topLanguages.length ? topLanguages.map(([language, count], index) => <LanguageBar key={language} language={language} count={count} total={repos.length} index={index} />) : <p>No language data detected.</p>}
              </TiltCard>
              <TiltCard className="repo-list" accent="#fb7185" delay={0.44}>
                <h3><span>04</span> TOP REPOSITORIES</h3>
                {topRepos.map((repo, index) => <RepoCard key={repo.id} repo={repo} index={index} />)}
              </TiltCard>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
