import { useState, useEffect } from "react";
import { supabase } from "./supabaseClient";

// ============================================================
// CONSTANTS
// ============================================================
const ADMIN_PASS = "dreampadel2025";
const BIRTHDAY = new Date("2025-07-18T00:00:00");

const EVENT_LABELS = {
  tuesday: "الثلاثاء",
  wednesday: "الأربعاء",
  friday: "الجمعة",
};

const BONUS_TYPES = [
  { id: "participate", label: "مشاركة", icon: "🎾", dynamic: true },
  { id: "first_place", label: "فريق أول 🥇", icon: "🥇", pts: 10 },
  { id: "player_of_day", label: "Player of the Day ⭐", icon: "⭐", pts: 10 },
  { id: "girls_team", label: "فريق بنات 👭", icon: "👭", pts: 10 },
  { id: "girls_first", label: "فريق بنات أول 👭🥇", icon: "🏆", pts: 50 },
];

function genId() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// ============================================================
// SUPABASE DATA HELPERS
// ============================================================
async function fetchPlayers() {
  const { data, error } = await supabase.from("players").select("*");
  if (error) { console.error(error); return []; }
  return data || [];
}

async function fetchLogs() {
  const { data, error } = await supabase
    .from("point_logs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) { console.error(error); return []; }
  return data || [];
}

async function fetchWeekPts() {
  const { data, error } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "week_points")
    .single();
  if (error || !data) return { tuesday: 20, wednesday: 20, friday: 30 };
  return data.value;
}

async function saveWeekPts(value) {
  await supabase.from("settings").upsert({ key: "week_points", value });
}

async function insertPlayer(player) {
  const { error } = await supabase.from("players").insert(player);
  return error;
}

async function insertLog(entry) {
  const { error } = await supabase.from("point_logs").insert(entry);
  return error;
}

function totalFromLogs(logs, playerId) {
  return logs.filter(l => l.player_id === playerId).reduce((s, l) => s + l.points, 0);
}

// ============================================================
// COUNTDOWN
// ============================================================
function useCountdown() {
  const [diff, setDiff] = useState(BIRTHDAY - new Date());
  useEffect(() => {
    const t = setInterval(() => setDiff(BIRTHDAY - new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (diff <= 0) return { done: true };
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return { d, h, m, s, done: false };
}

// ============================================================
// DESIGN TOKENS
// ============================================================
const C = {
  bg: "#07090f",
  surface: "rgba(255,255,255,0.04)",
  border: "rgba(255,255,255,0.08)",
  gold: "#f5c842",
  green: "#00d68f",
  blue: "#3b82f6",
  red: "#ef4444",
  text: "#f1f5f9",
  muted: "#64748b",
  dim: "#1e2535",
};

// ============================================================
// UI PRIMITIVES
// ============================================================
function Btn({ children, onClick, color = C.green, outline, disabled, small, style = {} }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: small ? "7px 16px" : "11px 22px",
      borderRadius: 10,
      border: outline ? `1.5px solid ${color}` : "none",
      background: outline ? "transparent" : disabled ? C.dim : color,
      color: outline ? color : disabled ? C.muted : "#07090f",
      fontWeight: 700,
      fontSize: small ? 12 : 14,
      cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: "inherit",
      transition: "opacity 0.15s",
      opacity: disabled ? 0.5 : 1,
      ...style,
    }}>{children}</button>
  );
}

function Input({ label, value, onChange, type = "text", placeholder, error }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <div style={{ color: C.muted, fontSize: 12, fontWeight: 600, marginBottom: 5 }}>{label}</div>}
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%", padding: "11px 14px",
          background: C.surface, border: `1.5px solid ${error ? C.red : C.border}`,
          borderRadius: 10, color: C.text, fontSize: 14,
          outline: "none", boxSizing: "border-box", fontFamily: "inherit",
        }}
      />
      {error && <div style={{ color: C.red, fontSize: 11, marginTop: 3 }}>{error}</div>}
    </div>
  );
}

function Card({ children, style = {}, gold }) {
  return (
    <div style={{
      background: C.surface,
      border: `1px solid ${gold ? C.gold + "44" : C.border}`,
      borderRadius: 16, padding: 20,
      ...style,
    }}>{children}</div>
  );
}

function Avatar({ name, size = 44 }) {
  const initials = name ? name.trim().split(" ").map(n => n[0]).join("").slice(0, 2) : "?";
  const colors = ["#f5c842", "#00d68f", "#3b82f6", "#f97316", "#a855f7", "#ec4899"];
  const color = colors[name ? name.charCodeAt(0) % colors.length : 0];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: color + "22", border: `2px solid ${color}44`,
      display: "flex", alignItems: "center", justifyContent: "center",
      color, fontWeight: 800, fontSize: size * 0.32,
    }}>{initials}</div>
  );
}

function Toast({ msg, type }) {
  if (!msg) return null;
  return (
    <div style={{
      position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)",
      background: type === "err" ? "#3b0a0a" : "#032b1a",
      border: `1px solid ${type === "err" ? C.red : C.green}55`,
      borderRadius: 12, padding: "13px 28px",
      color: type === "err" ? "#fca5a5" : "#6ee7b7",
      fontWeight: 700, fontSize: 14, zIndex: 9999,
      boxShadow: "0 12px 40px rgba(0,0,0,0.6)",
      whiteSpace: "nowrap",
    }}>{msg}</div>
  );
}

function Spinner() {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: C.gold, fontSize: 32 }}>🎾</div>
    </div>
  );
}

// ============================================================
// COUNTDOWN WIDGET
// ============================================================
function CountdownWidget() {
  const cd = useCountdown();
  if (cd.done) return (
    <Card gold style={{ textAlign: "center", padding: "24px 20px" }}>
      <div style={{ fontSize: 36 }}>🎂</div>
      <div style={{ color: C.gold, fontWeight: 900, fontSize: 22, marginTop: 8 }}>عيد ميلاد DREAM PADEL!</div>
    </Card>
  );
  return (
    <Card gold style={{ padding: "18px 20px" }}>
      <div style={{ color: C.muted, fontSize: 11, fontWeight: 600, marginBottom: 12, textAlign: "center" }}>
        ⏳ العد التنازلي لعيد ميلاد DREAM PADEL — 18 يوليو
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 10 }}>
        {[{ n: cd.d, l: "يوم" }, { n: cd.h, l: "ساعة" }, { n: cd.m, l: "دقيقة" }, { n: cd.s, l: "ثانية" }].map(x => (
          <div key={x.l} style={{ textAlign: "center", minWidth: 52 }}>
            <div style={{
              background: C.dim, borderRadius: 10,
              padding: "8px 4px",
              color: C.gold, fontWeight: 900, fontSize: 24,
              fontVariantNumeric: "tabular-nums",
            }}>{String(x.n).padStart(2, "0")}</div>
            <div style={{ color: C.muted, fontSize: 10, marginTop: 4 }}>{x.l}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ============================================================
// REGISTER SCREEN
// ============================================================
function RegisterScreen({ onBack, onRegistered, showToast }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    const e = {};
    if (!name.trim()) e.name = "الاسم مطلوب";
    if (!/^01[0-9]{9}$/.test(phone)) e.phone = "رقم موبايل مصري صحيح (11 رقم)";
    if (pass.length < 6) e.pass = "كلمة المرور 6 أحرف على الأقل";
    if (Object.keys(e).length) { setErr(e); return; }

    setLoading(true);

    // check phone exists
    const { data: existing } = await supabase.from("players").select("id").eq("phone", phone).maybeSingle();
    if (existing) {
      setErr({ phone: "الرقم ده مسجل بالفعل" });
      setLoading(false);
      return;
    }

    const player = {
      id: genId(),
      name: name.trim(),
      phone,
      pass,
      registered_at: new Date().toISOString(),
    };
    const error = await insertPlayer(player);
    setLoading(false);
    if (error) {
      showToast("حصل خطأ، حاول تاني", "err");
      return;
    }
    onRegistered(player);
  }

  return (
    <div style={{ padding: "24px 20px", maxWidth: 420, margin: "0 auto" }}>
      <button onClick={onBack} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, marginBottom: 20, fontFamily: "inherit" }}>
        ← رجوع
      </button>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 26, fontWeight: 900, color: C.text }}>إنشاء حساب 🎾</div>
        <div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>سجل في DREAM PADEL Loyalty</div>
      </div>
      <Input label="الاسم الكامل" value={name} onChange={setName} placeholder="أحمد محمد..." error={err.name} />
      <Input label="رقم الموبايل" value={phone} onChange={setPhone} placeholder="01xxxxxxxxx" error={err.phone} type="tel" />
      <Input label="كلمة المرور" value={pass} onChange={setPass} type="password" placeholder="اختار كلمة مرور..." error={err.pass} />
      <Btn onClick={submit} disabled={loading} style={{ width: "100%", marginTop: 8 }}>
        {loading ? "..." : "إنشاء الحساب"}
      </Btn>
    </div>
  );
}

// ============================================================
// LOGIN SCREEN
// ============================================================
function LoginScreen({ onPlayerLogin, onAdminLogin, onRegister, showToast }) {
  const [phone, setPhone] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function login() {
    if (pass === ADMIN_PASS) { onAdminLogin(); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from("players")
      .select("*")
      .eq("phone", phone)
      .eq("pass", pass)
      .maybeSingle();
    setLoading(false);
    if (error || !data) { setErr("رقم الموبايل أو كلمة المرور غلط"); return; }
    onPlayerLogin(data);
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, direction: "rtl" }}>
      <div style={{ width: "100%", maxWidth: 380 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20, margin: "0 auto 14px",
            background: `linear-gradient(135deg, ${C.gold}, #f97316)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 34, boxShadow: `0 0 32px ${C.gold}44`,
          }}>🎾</div>
          <div style={{ color: C.text, fontWeight: 900, fontSize: 24, letterSpacing: -0.5 }}>DREAM PADEL</div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>Loyalty Points System</div>
        </div>

        <Card>
          <Input label="رقم الموبايل" value={phone} onChange={v => { setPhone(v); setErr(""); }} placeholder="01xxxxxxxxx" type="tel" />
          <Input label="كلمة المرور" value={pass} onChange={v => { setPass(v); setErr(""); }} type="password" placeholder="••••••" />
          {err && <div style={{ color: C.red, fontSize: 12, marginBottom: 12, textAlign: "center" }}>{err}</div>}
          <Btn onClick={login} disabled={loading} style={{ width: "100%", background: `linear-gradient(135deg, ${C.gold}, #f97316)` }}>
            {loading ? "..." : "دخول"}
          </Btn>
          <div style={{ textAlign: "center", marginTop: 16 }}>
            <span style={{ color: C.muted, fontSize: 13 }}>لسه مسجلتش؟ </span>
            <button onClick={onRegister} style={{ background: "none", border: "none", color: C.green, fontWeight: 700, cursor: "pointer", fontSize: 13, fontFamily: "inherit" }}>
              إنشاء حساب
            </button>
          </div>
        </Card>

        <div style={{ textAlign: "center", color: C.muted, fontSize: 11, marginTop: 20 }}>
          🎁 الجائزة الكبرى — مضرب 3000 جنيه — 18 يوليو
        </div>
      </div>
    </div>
  );
}

// ============================================================
// PLAYER DASHBOARD
// ============================================================
function PlayerDashboard({ player, onLogout }) {
  const [total, setTotal] = useState(0);
  const [logs, setLogs] = useState([]);
  const [rank, setRank] = useState(0);
  const [weekPts, setWeekPts] = useState({ tuesday: 20, wednesday: 20, friday: 30 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [allPlayers, allLogs, wp] = await Promise.all([fetchPlayers(), fetchLogs(), fetchWeekPts()]);
      const myLogs = allLogs.filter(l => l.player_id === player.id);
      setLogs(myLogs);
      setTotal(totalFromLogs(allLogs, player.id));
      setWeekPts(wp);

      const totals = allPlayers.map(p => ({ id: p.id, total: totalFromLogs(allLogs, p.id) }));
      totals.sort((a, b) => b.total - a.total);
      setRank(totals.findIndex(p => p.id === player.id) + 1);
      setLoading(false);
    })();
  }, [player.id]);

  if (loading) return <Spinner />;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, direction: "rtl", fontFamily: "inherit" }}>
      {/* Header */}
      <div style={{ background: "rgba(0,0,0,0.5)", borderBottom: `1px solid ${C.border}`, padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar name={player.name} size={38} />
          <div>
            <div style={{ color: C.text, fontWeight: 700, fontSize: 14 }}>{player.name}</div>
            <div style={{ color: C.muted, fontSize: 11 }}>ID: {player.id}</div>
          </div>
        </div>
        <button onClick={onLogout} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 8, color: C.muted, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>
          خروج
        </button>
      </div>

      <div style={{ padding: "16px 20px", maxWidth: 500, margin: "0 auto" }}>
        <CountdownWidget />

        {/* Points Hero */}
        <div style={{
          margin: "16px 0",
          background: `linear-gradient(135deg, ${C.gold}18, #f9731618)`,
          border: `1px solid ${C.gold}33`,
          borderRadius: 20, padding: "24px 20px", textAlign: "center",
        }}>
          <div style={{ color: C.muted, fontSize: 12, marginBottom: 6 }}>نقاطك الإجمالية</div>
          <div style={{ color: C.gold, fontWeight: 900, fontSize: 52, lineHeight: 1 }}>{total}</div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>نقطة</div>
          {rank > 0 && (
            <div style={{
              display: "inline-block", marginTop: 12,
              background: C.dim, borderRadius: 20, padding: "4px 16px",
              color: rank <= 3 ? C.gold : C.muted, fontSize: 13, fontWeight: 700,
            }}>
              {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : "🎾"} المركز #{rank}
            </div>
          )}
        </div>

        {/* This Week Points */}
        <Card style={{ marginBottom: 16 }}>
          <div style={{ color: C.muted, fontSize: 12, fontWeight: 700, marginBottom: 12 }}>📅 نقاط المشاركة الأسبوع ده</div>
          <div style={{ display: "flex", gap: 8 }}>
            {Object.entries(weekPts).map(([ev, pts]) => (
              <div key={ev} style={{ flex: 1, background: C.dim, borderRadius: 10, padding: "10px 6px", textAlign: "center" }}>
                <div style={{ color: C.text, fontWeight: 800, fontSize: 18 }}>{pts}</div>
                <div style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>{EVENT_LABELS[ev]}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Bonus Guide */}
        <Card style={{ marginBottom: 16 }}>
          <div style={{ color: C.muted, fontSize: 12, fontWeight: 700, marginBottom: 12 }}>🎯 طريقة الحصول على المزيد</div>
          {[
            { icon: "🥇", text: "فريقك يجي أول", pts: "+10" },
            { icon: "⭐", text: "Player of the Day", pts: "+10" },
            { icon: "👭", text: "فريق بنات يشارك", pts: "+10" },
            { icon: "🏆", text: "فريق بنات يجي أول", pts: "+50" },
          ].map(b => (
            <div key={b.text} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ color: C.text, fontSize: 13 }}>{b.icon} {b.text}</div>
              <div style={{ color: C.green, fontWeight: 800, fontSize: 14 }}>{b.pts}</div>
            </div>
          ))}
        </Card>

        {/* History */}
        <div style={{ color: C.muted, fontSize: 12, fontWeight: 700, marginBottom: 10 }}>📋 سجل نقاطك</div>
        {logs.length === 0 ? (
          <div style={{ textAlign: "center", color: C.muted, padding: "32px 0", fontSize: 13 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🎾</div>
            مشاركتش في إيفنت لسه — روح العب!
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {logs.map((log) => (
              <div key={log.id} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                background: C.surface, border: `1px solid ${C.border}`,
                borderRadius: 12, padding: "12px 16px",
              }}>
                <div>
                  <div style={{ color: C.text, fontWeight: 600, fontSize: 13 }}>{log.reason}</div>
                  <div style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>
                    {new Date(log.created_at).toLocaleDateString("ar-EG")}
                  </div>
                </div>
                <div style={{ color: C.green, fontWeight: 900, fontSize: 18 }}>+{log.points}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// ADMIN PANEL
// ============================================================
function AdminPanel({ onLogout }) {
  const [tab, setTab] = useState("add"); // add | players | settings
  const [players, setPlayers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Add points form
  const [selPlayer, setSelPlayer] = useState("");
  const [selEvent, setSelEvent] = useState("tuesday");
  const [bonuses, setBonuses] = useState([]);
  const [weekPts, setWeekPts] = useState({ tuesday: 20, wednesday: 20, friday: 30 });
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    const [p, l, wp] = await Promise.all([fetchPlayers(), fetchLogs(), fetchWeekPts()]);
    setPlayers(p);
    setLogs(l);
    setWeekPts(wp);
    setLoading(false);
  }

  useEffect(() => { loadAll(); }, []);

  function showToast(msg, type = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function givePoints() {
    if (!selPlayer) { showToast("اختار لاعب الأول", "err"); return; }
    setSaving(true);
    const participationPts = weekPts[selEvent];
    const bonusPts = bonuses.reduce((s, b) => {
      const bt = BONUS_TYPES.find(x => x.id === b);
      return s + (bt?.pts || 0);
    }, 0);
    const total = participationPts + bonusPts;

    const reasons = ["مشاركة في " + EVENT_LABELS[selEvent]];
    bonuses.forEach(b => {
      const bt = BONUS_TYPES.find(x => x.id === b);
      if (bt) reasons.push(bt.label);
    });

    const error = await insertLog({
      player_id: selPlayer,
      points: total,
      reason: reasons.join(" + "),
      event: selEvent,
      created_at: new Date().toISOString(),
    });

    setSaving(false);
    if (error) {
      showToast("حصل خطأ", "err");
      return;
    }
    showToast(`✅ تمت إضافة ${total} نقطة`);
    setBonuses([]);
    setSelPlayer("");
    loadAll();
  }

  async function updateWeekPts() {
    await saveWeekPts(weekPts);
    showToast("تم تحديث النقاط الأسبوعية ✅");
  }

  if (loading) return <Spinner />;

  const filtered = players.filter(p => p.name.includes(search) || p.phone.includes(search))
    .map(p => ({ ...p, total: totalFromLogs(logs, p.id) }))
    .sort((a, b) => b.total - a.total);

  const tabs = [
    { id: "add", label: "➕ إضافة نقاط" },
    { id: "players", label: "👥 اللاعبين" },
    { id: "settings", label: "⚙️ الإعدادات" },
  ];

  const previewTotal = weekPts[selEvent] + bonuses.reduce((s, b) => s + (BONUS_TYPES.find(x => x.id === b)?.pts || 0), 0);

  return (
    <div style={{ minHeight: "100vh", background: C.bg, direction: "rtl", fontFamily: "inherit" }}>
      {/* Header */}
      <div style={{ background: "rgba(0,0,0,0.6)", borderBottom: `1px solid ${C.border}`, padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ color: C.gold, fontWeight: 900, fontSize: 15 }}>🎾 ADMIN — DREAM PADEL</div>
          <div style={{ color: C.muted, fontSize: 11 }}>لوحة تحكم المدير</div>
        </div>
        <button onClick={onLogout} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 8, color: C.muted, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>خروج</button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, padding: "12px 16px", borderBottom: `1px solid ${C.border}`, overflowX: "auto" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "8px 18px", borderRadius: 20, border: "none", cursor: "pointer",
            background: tab === t.id ? C.gold : C.surface,
            color: tab === t.id ? "#07090f" : C.muted,
            fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", fontFamily: "inherit",
          }}>{t.label}</button>
        ))}
      </div>

      <div style={{ padding: "16px 20px", maxWidth: 500, margin: "0 auto" }}>

        {/* ADD POINTS TAB */}
        {tab === "add" && (
          <div>
            <Card style={{ marginBottom: 16 }}>
              <div style={{ color: C.muted, fontSize: 12, fontWeight: 700, marginBottom: 12 }}>اختار اللاعب</div>
              <select value={selPlayer} onChange={e => setSelPlayer(e.target.value)} style={{
                width: "100%", padding: "11px 14px", background: C.dim, border: `1.5px solid ${C.border}`,
                borderRadius: 10, color: selPlayer ? C.text : C.muted, fontSize: 14,
                outline: "none", fontFamily: "inherit", appearance: "none",
              }}>
                <option value="">— اختار لاعب —</option>
                {players.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.phone.slice(-4)})</option>
                ))}
              </select>
            </Card>

            <Card style={{ marginBottom: 16 }}>
              <div style={{ color: C.muted, fontSize: 12, fontWeight: 700, marginBottom: 12 }}>اختار الإيفنت</div>
              <div style={{ display: "flex", gap: 8 }}>
                {Object.entries(EVENT_LABELS).map(([id, label]) => (
                  <button key={id} onClick={() => setSelEvent(id)} style={{
                    flex: 1, padding: "10px 0", borderRadius: 10, border: "none", cursor: "pointer",
                    background: selEvent === id ? C.gold : C.dim,
                    color: selEvent === id ? "#07090f" : C.muted,
                    fontWeight: 700, fontSize: 13, fontFamily: "inherit",
                  }}>{label}<br /><span style={{ fontSize: 11 }}>{weekPts[id]} pt</span></button>
                ))}
              </div>
            </Card>

            <Card style={{ marginBottom: 16 }}>
              <div style={{ color: C.muted, fontSize: 12, fontWeight: 700, marginBottom: 12 }}>بونصات إضافية (اختياري)</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {BONUS_TYPES.filter(b => b.id !== "participate").map(b => {
                  const active = bonuses.includes(b.id);
                  return (
                    <button key={b.id} onClick={() => setBonuses(prev => active ? prev.filter(x => x !== b.id) : [...prev, b.id])} style={{
                      padding: "10px 14px", borderRadius: 10, cursor: "pointer",
                      background: active ? C.green + "22" : C.dim,
                      border: `1.5px solid ${active ? C.green + "66" : "transparent"}`,
                      color: active ? C.green : C.muted,
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      fontFamily: "inherit", textAlign: "right",
                    }}>
                      <span style={{ color: active ? C.green : C.gold, fontWeight: 800 }}>+{b.pts}</span>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{b.icon} {b.label}</span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Preview */}
            {selPlayer && (
              <div style={{
                background: C.green + "11", border: `1px solid ${C.green}33`,
                borderRadius: 12, padding: "14px 16px", marginBottom: 16, textAlign: "center",
              }}>
                <div style={{ color: C.muted, fontSize: 12 }}>إجمالي النقاط اللي هتتضاف</div>
                <div style={{ color: C.green, fontWeight: 900, fontSize: 36 }}>+{previewTotal}</div>
              </div>
            )}

            <Btn onClick={givePoints} disabled={saving} style={{ width: "100%", background: `linear-gradient(135deg, ${C.green}, #059669)` }}>
              {saving ? "..." : "✅ إضافة النقاط"}
            </Btn>
          </div>
        )}

        {/* PLAYERS TAB */}
        {tab === "players" && (
          <div>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="🔍 ابحث بالاسم أو الموبايل..."
              style={{
                width: "100%", padding: "11px 14px", marginBottom: 14,
                background: C.surface, border: `1px solid ${C.border}`,
                borderRadius: 10, color: C.text, fontSize: 14,
                outline: "none", fontFamily: "inherit", boxSizing: "border-box",
              }}
            />
            <div style={{ color: C.muted, fontSize: 11, marginBottom: 12 }}>
              {filtered.length} لاعب مسجل
            </div>
            {filtered.map((p, i) => (
              <div key={p.id} style={{
                display: "flex", alignItems: "center", gap: 12,
                background: C.surface, border: `1px solid ${i < 3 ? C.gold + "33" : C.border}`,
                borderRadius: 14, padding: "12px 14px", marginBottom: 8,
              }}>
                <div style={{ color: i < 3 ? C.gold : C.muted, fontWeight: 800, fontSize: 14, width: 22, textAlign: "center" }}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                </div>
                <Avatar name={p.name} size={38} />
                <div style={{ flex: 1 }}>
                  <div style={{ color: C.text, fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                  <div style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>📞 {p.phone} · ID: {p.id}</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ color: C.gold, fontWeight: 900, fontSize: 20 }}>{p.total}</div>
                  <div style={{ color: C.muted, fontSize: 10 }}>نقطة</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === "settings" && (
          <div>
            <Card>
              <div style={{ color: C.text, fontWeight: 700, marginBottom: 16 }}>📅 نقاط المشاركة الأسبوع ده</div>
              {Object.entries(EVENT_LABELS).map(([id, label]) => (
                <div key={id} style={{ marginBottom: 14 }}>
                  <div style={{ color: C.muted, fontSize: 12, marginBottom: 6 }}>{label}</div>
                  <input
                    type="number"
                    value={weekPts[id]}
                    onChange={e => setWeekPts(prev => ({ ...prev, [id]: Number(e.target.value) }))}
                    style={{
                      width: "100%", padding: "10px 14px",
                      background: C.dim, border: `1.5px solid ${C.border}`,
                      borderRadius: 10, color: C.text, fontSize: 16, fontWeight: 700,
                      outline: "none", fontFamily: "inherit", boxSizing: "border-box",
                    }}
                  />
                </div>
              ))}
              <Btn onClick={updateWeekPts} style={{ width: "100%" }}>
                💾 حفظ النقاط الأسبوعية
              </Btn>
            </Card>
          </div>
        )}
      </div>

      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  );
}

// ============================================================
// APP ROOT
// ============================================================
export default function App() {
  const [screen, setScreen] = useState("login"); // login | register | player | admin
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(msg, type = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  const fontImport = (
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap'); *{box-sizing:border-box} select option{background:#1e2535;color:#f1f5f9} body{margin:0}`}</style>
  );

  if (screen === "register") return (
    <div style={{ minHeight: "100vh", background: C.bg, direction: "rtl", fontFamily: "'Cairo','Segoe UI',sans-serif" }}>
      {fontImport}
      <RegisterScreen
        onBack={() => setScreen("login")}
        onRegistered={(p) => { setCurrentPlayer(p); setScreen("player"); showToast("أهلاً " + p.name + "! 🎾"); }}
        showToast={showToast}
      />
      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  );

  if (screen === "player") return (
    <div style={{ fontFamily: "'Cairo','Segoe UI',sans-serif" }}>
      {fontImport}
      <PlayerDashboard player={currentPlayer} onLogout={() => { setCurrentPlayer(null); setScreen("login"); }} />
      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  );

  if (screen === "admin") return (
    <div style={{ fontFamily: "'Cairo','Segoe UI',sans-serif" }}>
      {fontImport}
      <AdminPanel onLogout={() => setScreen("login")} />
    </div>
  );

  return (
    <div style={{ fontFamily: "'Cairo','Segoe UI',sans-serif" }}>
      {fontImport}
      <LoginScreen
        onPlayerLogin={(p) => { setCurrentPlayer(p); setScreen("player"); }}
        onAdminLogin={() => setScreen("admin")}
        onRegister={() => setScreen("register")}
        showToast={showToast}
      />
      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  );
}
