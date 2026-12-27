
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getDatabase,
  ref,
  onValue
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import {
  getAuth,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// ================= FIREBASE CONFIG =================
const firebaseConfig = {
  apiKey: "ใส่ apiKey เดิมของคุณ",
  authDomain: "ai-water-monitor.firebaseapp.com",
  databaseURL: "https://ai-water-monitor-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ai-water-monitor",
  storageBucket: "ai-water-monitor.firebasestorage.app",
  messagingSenderId: "579705294876",
  appId: "1:579705294876:web:b59fe0a693afa4a6eb8fd9",
  measurementId: "G-7ZBKJV2KXL"
};

// ================= INITIALIZE =================
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

const latestRef = ref(db, "readings/latest");
const historyRef = ref(db, "readings/history");

const $ = (id) => document.getElementById(id);

let vals = {
  ph: null,
  tds: null,
  turb: null,
  ts: null,
  device: "ESP32"
};

let historyItems = [];

// ================= UTILITIES =================
function numberOrNull(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    value === "--" ||
    value === "—"
  ) return null;

  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatTime(ts) {
  if (!ts) return "ยังไม่มีข้อมูล";

  let date;

  if (typeof ts === "number") {
    date = new Date(ts < 1e12 ? ts * 1000 : ts);
  } else {
    date = new Date(ts);
  }

  if (Number.isNaN(date.getTime())) return String(ts);

  return date.toLocaleString("th-TH");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getTimestamp(item) {
  return item?.timestamp ?? item?.ts ?? null;
}

// ================= SENSOR STATUS =================
function statePh(v) {
  if (v === null) return { label: "ยังไม่มีข้อมูล", level: "none" };
  if (v < 6.5 || v > 8.5) {
    return { label: "แจ้งเตือน", level: "danger" };
  }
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

// ================= OVERALL ASSESSMENT =================
function assessOverall() {
  const p = statePh(vals.ph);
  const t = stateTds(vals.tds);
  const u = stateTurb(vals.turb);

  const states = [p, t, u];

  const hasAny = states.some(s => s.level !== "none");

  if (!hasAny) {
    return {
      level: "none",
      title: "รอรับข้อมูลจากเซนเซอร์",
      sub: "กำลังรอข้อมูลจาก ESP32",
      p, t, u
    };
  }

  if (states.some(s => s.level === "danger")) {
    return {
      level: "danger",
      title: "พบค่าเกินเกณฑ์อันตราย",
      sub: "ควรตรวจสอบคุณภาพน้ำและตรวจวัดซ้ำ",
      p, t, u
    };
  }

  if (states.some(s => s.level === "warn")) {
    return {
      level: "warn",
      title: "ควรเฝ้าระวังคุณภาพน้ำ",
      sub: "มีบางพารามิเตอร์อยู่ในระดับเฝ้าระวัง",
      p, t, u
    };
  }

  return {
    level: "ok",
    title: "อยู่ในเกณฑ์คัดกรองเบื้องต้น",
    sub: "ค่าที่ได้รับยังไม่เกินเกณฑ์เตือนของระบบ",
    p, t, u
  };
}

// ================= CONNECTION STATUS =================
function setConn(message, status) {
  const el = $("connection");

  if (el) {
    el.className = "status " + status;

    const text = $("connectionText");
    if (text) text.textContent = message;
  }

  const footer = $("footerStatus");
  if (footer) footer.textContent = message;

  const dot = $("sensorDot");
  if (dot) {
    dot.className = "sensor-dot " +
      (status === "online" ? "online" : "offline");
  }

  const sensorStatus = $("sensorStatus");
  if (sensorStatus) {
    sensorStatus.textContent =
      status === "online"
        ? "เชื่อมต่อ Firebase แล้ว"
        : "ไม่สามารถเชื่อมต่อ Firebase";
  }
}

// ================= RENDER DASHBOARD =================
function render() {
  const overall = assessOverall();
  const timeStr = formatTime(vals.ts);

  if ($("updatedText")) {
    $("updatedText").textContent = timeStr;
  }

  if ($("lastUpdated")) {
    $("lastUpdated").textContent =
      vals.ts ? timeStr : "--:--:--";
  }

  if ($("overallText")) {
    $("overallText").textContent = overall.title;
  }

  if ($("overallSub")) {
    $("overallSub").textContent = overall.sub;
  }

  if ($("overallIcon")) {
    $("overallIcon").textContent =
      overall.level === "danger" ? "⚠️" :
      overall.level === "warn" ? "🔔" :
      overall.level === "ok" ? "✅" : "💧";
  }

  // Sensor values
  $("phValue").textContent =
    vals.ph === null ? "--" : vals.ph.toFixed(2);

  $("tdsValue").textContent =
    vals.tds === null ? "--" : vals.tds.toFixed(0);

  $("turbidityValue").textContent =
    vals.turb === null ? "--" : vals.turb.toFixed(2);

  $("phState").textContent = overall.p.label;
  $("tdsState").textContent = overall.t.label;
  $("turbidityState").textContent = overall.u.label;

  // Device
  if ($("deviceName")) {
    $("deviceName").textContent = vals.device || "ESP32";
  }

  // AI Analysis
  $("analysisText").textContent =
    overall.level === "none"
      ? "ยังไม่มีข้อมูลเพียงพอสำหรับการวิเคราะห์ กรุณาตรวจสอบการเชื่อมต่อ ESP32"
      : overall.title + " — " + overall.sub;

  $("analysisValues").innerHTML = [
    ["pH", vals.ph === null ? "--" : vals.ph.toFixed(2), overall.p.label],
    ["TDS", vals.tds === null ? "--" : vals.tds.toFixed(0) + " mg/L", overall.t.label],
    ["ความขุ่น", vals.turb === null ? "--" : vals.turb.toFixed(2) + " NTU", overall.u.label],
    ["อุปกรณ์", vals.device, "Connected"]
  ].map(([name, value, status]) => `
    <div class="analysis-item">
      <span>${escapeHTML(name)}</span>
      <strong>${escapeHTML(value)}</strong>
      <small>${escapeHTML(status)}</small>
    </div>
  `).join("");

  // Risk Level
  const risks = [
    ["pH", overall.p],
    ["TDS", overall.t],
    ["ความขุ่น", overall.u]
  ];

  $("riskList").innerHTML = risks.map(([name, status]) => `
    <div class="risk-item ${status.level === "none" ? "" : status.level}">
      <strong>${escapeHTML(name)}</strong>
      <p>สถานะ: ${escapeHTML(status.label)}</p>
    </div>
  `).join("");

  // Recommendations
  const recommendations = [];

  if (vals.ph === null) {
    recommendations.push("รอข้อมูล pH จากเซนเซอร์");
  } else if (overall.p.level === "danger") {
    recommendations.push("ค่า pH อยู่นอกช่วง 6.5–8.5 ควรตรวจสอบการสอบเทียบหัววัดและวัดซ้ำ");
  } else {
    recommendations.push("ค่า pH อยู่ในช่วงคัดกรองเบื้องต้น");
  }

  if (vals.tds === null) {
    recommendations.push("รอข้อมูล TDS จากเซนเซอร์");
  } else if (overall.t.level === "danger") {
    recommendations.push("ค่า TDS ตั้งแต่ 1,000 mg/L ควรตรวจสอบแหล่งที่มาของสารละลาย");
  } else if (overall.t.level === "warn") {
    recommendations.push("ค่า TDS ตั้งแต่ 500 mg/L ควรติดตามแนวโน้มอย่างต่อเนื่อง");
  } else {
    recommendations.push("ค่า TDS ยังไม่ถึงเกณฑ์เฝ้าระวังของระบบ");
  }

  if (vals.turb === null) {
    recommendations.push("รอข้อมูลความขุ่นจากเซนเซอร์");
  } else if (overall.u.level === "danger") {
    recommendations.push("ความขุ่นตั้งแต่ 10 NTU ควรตรวจสอบตะกอนและวัดซ้ำ");
  } else if (overall.u.level === "warn") {
    recommendations.push("ความขุ่นตั้งแต่ 5 NTU ควรเฝ้าระวังและตรวจสอบซ้ำ");
  } else {
    recommendations.push("ค่าความขุ่นยังไม่ถึงเกณฑ์เฝ้าระวังของระบบ");
  }

  recommendations.push(
    "ผลจากเครื่องต้นแบบเป็นการคัดกรองเบื้องต้น ไม่สามารถยืนยันความปลอดภัยในการบริโภคน้ำได้"
  );

  $("recommendations").innerHTML = recommendations.map(item => `
    <div class="recommendation-item">
      <p>${escapeHTML(item)}</p>
    </div>
  `).join("");
}

// ================= HISTORY =================
function renderHistory() {
  const body = $("historyBody");

  if (!historyItems.length) {
    body.innerHTML =
      `<tr><td colspan="5" class="empty-state">ยังไม่มีประวัติข้อมูล</td></tr>`;
    return;
  }

  body.innerHTML = historyItems.map(item => {
    const ph = numberOrNull(item.ph);
    const tds = numberOrNull(item.tds);
    const turb = numberOrNull(item.turb);

    const status = assessItem(ph, tds, turb);

    return `
      <tr>
        <td>${escapeHTML(formatTime(item.ts))}</td>
        <td>${ph === null ? "--" : ph.toFixed(2)}</td>
        <td>${tds === null ? "--" : tds.toFixed(0)}</td>
        <td>${turb === null ? "--" : turb.toFixed(2)}</td>
        <td>${escapeHTML(status)}</td>
      </tr>
    `;
  }).join("");
}

function assessItem(ph, tds, turb) {
  const states = [
    statePh(ph),
    stateTds(tds),
    stateTurb(turb)
  ];

  if (states.some(s => s.level === "danger")) return "อันตราย";
  if (states.some(s => s.level === "warn")) return "เฝ้าระวัง";
  if (states.every(s => s.level === "none")) return "ไม่มีข้อมูล";
  return "ปกติ";
}

function updateHistory(data) {
  if (!data) {
    historyItems = [];
    renderHistory();
    return;
  }

  historyItems = Object.entries(data)
    .map(([key, item]) => ({
      key,
      ts: getTimestamp(item),
      ph: numberOrNull(item.ph ?? item.pH ?? item.PH),
      tds: numberOrNull(item.tds ?? item.TDS),
      turb: numberOrNull(
        item.turbidity_ntu ?? item.turbidity ?? item.turb
      )
    }))
    .sort((a, b) => {
      const ta = new Date(a.ts || 0).getTime();
      const tb = new Date(b.ts || 0).getTime();
      return tb - ta;
    })
    .slice(0, 30);

  renderHistory();
}

// ================= REFRESH BUTTON =================
$("refreshBtn")?.addEventListener("click", () => {
  const btn = $("refreshBtn");
  btn.textContent = "↻ Updated";
  setTimeout(() => {
    btn.textContent = "↻ Refresh";
  }, 1200);

  renderHistory();
});

// ================= NAVIGATION =================
document.querySelectorAll(".nav").forEach(btn => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.page;

    document.querySelectorAll(".nav").forEach(nav => {
      nav.classList.toggle("active", nav === btn);
    });

    document.querySelectorAll(".page").forEach(page => {
      page.classList.toggle(
        "active",
        page.id === "page-" + target
      );
    });
  });
});

// ================= READ LATEST DATA =================
function updateLatest(data) {
  if (!data) {
    vals = {
      ph: null,
      tds: null,
      turb: null,
      ts: null,
      device: "ESP32"
    };

    render();
    setConn("รอข้อมูลจาก ESP32", "online");
    return;
  }

  vals = {
    ph: numberOrNull(data.ph ?? data.pH ?? data.PH),
    tds: numberOrNull(data.tds ?? data.TDS),
    turb: numberOrNull(
      data.turbidity_ntu ?? data.turbidity ?? data.turb
    ),
    ts: getTimestamp(data) || Date.now(),
    device: data.device || "ESP32"
  };

  render();

  const hasData = [
    vals.ph,
    vals.tds,
    vals.turb
  ].some(value => value !== null);

  setConn(
    hasData ? "ออนไลน์ (เรียลไทม์)" : "รอข้อมูลเซนเซอร์",
    "online"
  );
}

// ================= FIREBASE AUTHENTICATION =================
setConn("กำลังเข้าสู่ระบบ Firebase...", "offline");

signInAnonymously(auth)
  .then(() => {
    console.log("Firebase Authentication สำเร็จ");

    setConn("เชื่อมต่อ Firebase แล้ว", "online");

    // อ่านข้อมูลล่าสุด
    onValue(
      latestRef,
      snapshot => {
        console.log("LATEST:", snapshot.val());
        updateLatest(snapshot.val());
      },
      error => {
        console.error("Latest read error:", error);
        setConn("อ่านข้อมูลล่าสุดไม่ได้", "offline");
      }
    );

    // อ่านประวัติ
    onValue(
      historyRef,
      snapshot => {
        console.log("HISTORY:", snapshot.val());
        updateHistory(snapshot.val());
      },
      error => {
        console.error("History read error:", error);
        setConn("อ่านประวัติไม่ได้", "offline");
      }
    );
  })
  .catch(error => {
    console.error("Firebase Authentication Error:", error);
    setConn("เข้าสู่ระบบ Firebase ไม่สำเร็จ", "offline");
  });

render();
renderHistory();
