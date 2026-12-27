import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getDatabase, ref, onValue, get, query, limitToLast } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDzggmXC5nZJP53s10xJRApKWEMX4QnMm4",
  authDomain: "ai-water-monitor.firebaseapp.com",
  databaseURL: "https://ai-water-monitor-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ai-water-monitor",
  storageBucket: "ai-water-monitor.firebasestorage.app",
  messagingSenderId: "579705294876",
  appId: "1:579705294876:web:b59fe0a693afa4a6eb8fd9",
  measurementId: "G-7ZBKJV2KXL"
};

const $ = (id) => document.getElementById(id);

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);
const waterRef = ref(db, "water-monitor");

let vals = { ph: null, tds: null, turb: null, ts: null };
let historyItems = [];

function numberOrNull(value) {
  if (value === null || value === undefined || value === "" || value === "--" || value === "—") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatTime(ts) {
  if (!ts) return new Date().toLocaleString("th-TH");
  const d = typeof ts === "number" ? new Date(ts < 1e12 ? ts * 1000 : ts) : new Date(ts);
  return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString("th-TH");
}

function statePh(v) {
  if (v === null) return { label: "ยังไม่มีข้อมูล", level: "none" };
  if (v < 6.5 || v > 8.5) return { label: "แจ้งเตือน", level: "danger" };
  return { label: "ปกติ", level: "ok" };
}

function stateTds(v) {
  if (v === null) return { label: "ยังไม่มีข้อมูล", level: "none" };
  if (v >= 1000) return { label: "อันตราย", level: "danger" };
  if (v >= 500) return { label: "เฝ้าระวัง", level: "warn" };
  return { label: "ปกติ", level: "ok" };
}

function stateTurb(v) {
  if (v === null) return { label: "ยังไม่มีข้อมูล", level: "none" };
  if (v >= 10) return { label: "อันตราย", level: "danger" };
  if (v >= 5) return { label: "เฝ้าระวัง", level: "warn" };
  return { label: "ปกติ", level: "ok" };
}

function assessOverall() {
  const p = statePh(vals.ph);
  const t = stateTds(vals.tds);
  const u = stateTurb(vals.turb);
  const states = [p, t, u];
  const hasAny = states.some((s) => s.level !== "none");
  if (!hasAny) {
    return { level: "none", title: "รอรับข้อมูลจากเซนเซอร์", sub: "เชื่อมต่อ ESP32 เพื่อเริ่มติดตามคุณภาพน้ำ", p, t, u };
  }
  if (states.some((s) => s.level === "danger")) {
    return { level: "danger", title: "พบค่าเกินเกณฑ์อันตราย", sub: "ควรตรวจสอบเซนเซอร์และเก็บตัวอย่างยืนยันเพิ่มเติม", p, t, u };
  }
  if (states.some((s) => s.level === "warn")) {
    return { level: "warn", title: "ควรเฝ้าระวังคุณภาพน้ำ", sub: "มีบางพารามิเตอร์เข้าใกล้หรือเกินเกณฑ์เฝ้าระวัง", p, t, u };
  }
  return { level: "ok", title: "อยู่ในเกณฑ์คัดกรองเบื้องต้น", sub: "ค่าที่ได้รับยังไม่เกินเกณฑ์เตือนของระบบ", p, t, u };
}

function render() {
  const overall = assessOverall();
  const timeStr = vals.ts ? formatTime(vals.ts) : "—";

  $("updatedText").textContent = timeStr;
  if (vals.ts) $("lastUpdated").textContent = `อัปเดต ${timeStr}`;

  $("overallText").textContent = overall.title;
  $("overallSub").textContent = overall.sub;

  $("phValue").textContent = vals.ph === null ? "--" : vals.ph.toFixed(1);
  $("tdsValue").textContent = vals.tds === null ? "--" : String(Math.round(vals.tds));
  $("turbidityValue").textContent = vals.turb === null ? "--" : vals.turb.toFixed(1);

  $("phState").textContent = overall.p.label;
  $("tdsState").textContent = overall.t.label;
  $("turbidityState").textContent = overall.u.label;

  const dot = $("sensorDot");
  if (dot) dot.className = "dot " + (overall.level === "none" ? "" : overall.level);
  $("sensorStatus").textContent = overall.level === "none" ? "รอข้อมูลจาก ESP32" : "กำลังส่งข้อมูล";

  // AI Analysis
  $("analysisText").textContent =
    overall.level === "none"
      ? "ยังไม่มีข้อมูลเพียงพอสำหรับการวิเคราะห์ กรุณาเชื่อมต่อ ESP32"
      : `${overall.title} — ${overall.sub}`;

  $("analysisValues").innerHTML = [
    ["pH", vals.ph === null ? "--" : vals.ph.toFixed(1), overall.p.label],
    ["TDS", vals.tds === null ? "--" : `${Math.round(vals.tds)} mg/L`, overall.t.label],
    ["ความขุ่น", vals.turb === null ? "--" : `${vals.turb.toFixed(1)} NTU`, overall.u.label]
  ]
    .map(([k, v, st]) => `<div class="panel"><b>${k}</b><div>${v}</div><small>${st}</small></div>`)
    .join("");

  // Risk Level
  $("riskList").innerHTML = [
    ["pH", overall.p],
    ["TDS", overall.t],
    ["ความขุ่น", overall.u]
  ]
    .map(([name, st]) => `<div class="panel"><b>${name}</b><span>${st.label}</span></div>`)
    .join("");

  // Recommendations
  const recs = [];
  if (vals.ph === null) recs.push("รอข้อมูล pH จากเซนเซอร์");
  else if (overall.p.level === "danger") recs.push("ค่า pH อยู่นอกช่วง 6.5–8.5 ควรตรวจสอบเทียบหัววัดและวัดซ้ำ");
  else recs.push("ค่า pH อยู่ในช่วงคัดกรองเบื้องต้น");

  if (vals.tds === null) recs.push("รอข้อมูล TDS จากเซนเซอร์");
  else if (overall.t.level === "danger") recs.push("TDS ถึงหรือเกิน 1,000 mg/L ควรจำกัดการใช้น้ำและตรวจหาแหล่งปนเปื้อน");
  else if (overall.t.level === "warn") recs.push("TDS ตั้งแต่ 500 mg/L ควรติดตามแนวโน้มต่อเนื่อง");
  else recs.push("TDS ไม่เกินเกณฑ์เฝ้าระวังเบื้องต้น");

  if (vals.turb === null) recs.push("รอข้อมูลความขุ่นจากเซนเซอร์");
  else if (overall.u.level === "danger") recs.push("ความขุ่นตั้งแต่ 10 NTU ควรตรวจสอบตะกอนและส่งตัวอย่างตรวจยืนยัน");
  else if (overall.u.level === "warn") recs.push("ความขุ่นตั้งแต่ 5 NTU ควรเฝ้าระวังและตรวจซ้ำ");
  else recs.push("ความขุ่นอยู่ในเกณฑ์เริ่มต้น");

  recs.push("หลีกเลี่ยงการสัมผัสหรือบริโภคน้ำจากผลของเครื่องต้นแบบเพียงอย่างเดียว");
  $("recommendations").innerHTML = recs.map((r) => `<div class="panel">${r}</div>`).join("");
}

function renderHistory() {
  const body = $("historyBody");
  if (!historyItems.length) {
    body.innerHTML = `<tr><td colspan="4" class="empty">ยังไม่มีข้อมูล</td></tr>`;
    return;
  }
  body.innerHTML = historyItems
    .map(
      (row) =>
        `<tr><td>${row.time}</td><td>${row.ph ?? "--"}</td><td>${row.tds ?? "--"}</td><td>${row.turb ?? "--"}</td></tr>`
    )
    .join("");
}

async function loadHistorySnapshot() {
  try {
    const histRef = query(ref(db, "water-monitor/history"), limitToLast(30));
    const snap = await get(histRef);
    if (!snap.exists()) return;
    const raw = snap.val();
    const list = Object.values(raw)
      .map((item) => ({
        ts: item.timestamp ?? item.ts ?? 0,
        time: formatTime(item.timestamp ?? item.ts),
        ph: numberOrNull(item.ph ?? item.pH),
        tds: numberOrNull(item.tds ?? item.TDS),
        turb: numberOrNull(item.turbidity ?? item.turb)
      }))
      .sort((a, b) => Number(b.ts) - Number(a.ts));
    historyItems = list;
    renderHistory();
  } catch (err) {
    console.warn("History read skipped:", err);
  }
}

// Navigation
document.querySelectorAll(".nav").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === `page-${btn.dataset.page}`));
  });
});

$("refreshBtn")?.addEventListener("click", loadHistorySnapshot);

render();
renderHistory();

function setConn(text, cls) {
  const el = $("connection");
  el.textContent = text;
  el.className = `status ${cls}`;
  $("footerStatus").textContent = text;
}

signInAnonymously(auth)
  .then(() => {
    setConn("● เชื่อมต่อ Firebase แล้ว", "online");
    loadHistorySnapshot();

    onValue(
      waterRef,
      (snapshot) => {
        const data = snapshot.val();
        if (!data) {
          vals = { ph: null, tds: null, turb: null, ts: null };
          setConn("● รอข้อมูล ESP32", "online");
          render();
          return;
        }
        const src = data.sensors || data;
        vals = {
          ph: numberOrNull(src.ph ?? src.pH ?? src.PH),
          tds: numberOrNull(src.tds ?? src.TDS),
          turb: numberOrNull(src.turbidity ?? src.turb ?? src.Turbidity),
          ts: data.timestamp ?? src.timestamp ?? data.ts ?? Date.now()
        };

        const hasLive = [vals.ph, vals.tds, vals.turb].some((v) => v !== null);
        setConn(hasLive ? "● ออนไลน์ (เรียลไทม์)" : "● รอข้อมูล ESP32", "online");

        if (hasLive) {
          historyItems.unshift({
            time: formatTime(vals.ts),
            ph: vals.ph === null ? "--" : vals.ph.toFixed(1),
            tds: vals.tds === null ? "--" : String(Math.round(vals.tds)),
            turb: vals.turb === null ? "--" : vals.turb.toFixed(1)
          });
          historyItems = historyItems.slice(0, 30);
          renderHistory();
        }
        render();
      },
      (error) => {
        console.error(error);
        setConn("● อ่านฐานข้อมูลไม่ได้ (ตรวจ Rules)", "offline");
      }
    );
  })
  .catch((error) => {
    console.error(error);
    setConn("● เข้าสู่ระบบ Firebase ไม่สำเร็จ", "offline");
  });
