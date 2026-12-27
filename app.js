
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

// ========================================
// FIREBASE CONFIG (PROJECT เดิมของคุณ)
// ========================================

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

// ========================================
// INITIALIZE
// ========================================

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

const waterRef = ref(db, "water-monitor");

const $ = id => document.getElementById(id);

let values = {
  ph: null,
  tds: null,
  turbidity: null
};

let historyData = [];
let lastDataKey = "";

// ========================================
// HELPER
// ========================================

function toNumber(value) {
  if (value === null || value === undefined ||
      value === "" || value === "--") return null;

  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function format(value, digits = 1) {
  return value === null ? "--" : value.toFixed(digits);
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

function setConnection(status, online = false) {
  const el = $("connection");

  if (el) {
    el.textContent = online
      ? "● เชื่อมต่อ Firebase แล้ว"
      : "● " + status;

    el.className = online
      ? "status online"
      : "status offline";
  }

  setText("footerStatus", online
    ? "Firebase Connected"
    : status
  );

  setText("sensorStatus", online
    ? "กำลังรับข้อมูลจาก Firebase"
    : status
  );

  const dot = $("sensorDot");

  if (dot) {
    dot.classList.toggle("online", online);
  }
}

// ========================================
// ASSESSMENT
// ========================================

function assess(value, type) {
  if (value === null) {
    return {
      level: "ไม่มีข้อมูล",
      risk: 0
    };
  }

  if (type === "ph") {
    if (value < 6.5 || value > 8.5)
      return { level: "ผิดปกติ", risk: 2 };

    return { level: "ปกติ", risk: 0 };
  }

  if (type === "tds") {
    if (value >= 1000)
      return { level: "อันตราย", risk: 2 };

    if (value >= 500)
      return { level: "เฝ้าระวัง", risk: 1 };

    return { level: "ปกติ", risk: 0 };
  }

  if (type === "turbidity") {
    if (value >= 10)
      return { level: "อันตราย", risk: 2 };

    if (value >= 5)
      return { level: "เฝ้าระวัง", risk: 1 };

    return { level: "ปกติ", risk: 0 };
  }
}

function getOverall() {
  const checks = [
    assess(values.ph, "ph"),
    assess(values.tds, "tds"),
    assess(values.turbidity, "turbidity")
  ];

  const available = checks.filter(
    x => x.level !== "ไม่มีข้อมูล"
  );

  if (!available.length) {
    return {
      level: "รอรับข้อมูลจากเซนเซอร์",
      risk: 0,
      count: 0
    };
  }

  const risk = Math.max(...available.map(x => x.risk));

  return {
    level: risk === 2
      ? "พบความผิดปกติ"
      : risk === 1
        ? "เฝ้าระวังคุณภาพน้ำ"
        : "อยู่ในช่วงปกติ",

    risk,
    count: available.length
  };
}

// ========================================
// UPDATE DASHBOARD
// ========================================

function renderDashboard() {
  const overall = getOverall();

  setText("phValue", format(values.ph));
  setText("tdsValue", format(values.tds, 0));
  setText("turbidityValue", format(values.turbidity));

  const ph = assess(values.ph, "ph");
  const tds = assess(values.tds, "tds");
  const turb = assess(values.turbidity, "turbidity");

  setText("phState", ph.level);
  setText("tdsState", tds.level);
  setText("turbidityState", turb.level);

  setText("overallText", overall.level);

  setText(
    "overallSub",
    overall.count
      ? `ได้รับข้อมูลจากเซนเซอร์ ${overall.count}/3 รายการ`
      : "กำลังรอข้อมูลจาก ESP32"
  );

  const now = new Date().toLocaleString("th-TH");

  setText("updatedText", now);
  setText("lastUpdated", "อัปเดตล่าสุด " + now);

  renderAnalysis();
  renderRisk();
  renderRecommendations();
}

// ========================================
// AI ANALYSIS
// ========================================

function renderAnalysis() {
  const overall = getOverall();

  let message = "ยังไม่มีข้อมูลเพียงพอสำหรับการวิเคราะห์";

  if (overall.count) {
    if (overall.risk === 2) {
      message =
        "ตรวจพบค่าที่ผิดปกติตามเกณฑ์ต้นแบบ ควรตรวจสอบเซนเซอร์และเก็บตัวอย่างน้ำเพื่อตรวจยืนยัน";
    } else if (overall.risk === 1) {
      message =
        "ตรวจพบค่าที่อยู่ในระดับเฝ้าระวัง ควรติดตามข้อมูลอย่างต่อเนื่องและตรวจวัดซ้ำ";
    } else {
      message =
        "ค่าที่ได้รับยังอยู่ในช่วงเกณฑ์สาธิต ไม่พบค่าที่เกินเกณฑ์คัดกรองเบื้องต้น ทั้งนี้ไม่ได้ยืนยันว่าน้ำปลอดภัย";
    }
  }

  setText("analysisText", message);

  const items = [
    ["pH", values.ph, "ph"],
    ["TDS", values.tds, "tds"],
    ["ความขุ่น", values.turbidity, "turbidity"]
  ];

  const el = $("analysisValues");

  if (el) {
    el.innerHTML = items.map(([name, value, type]) => {
      const result = assess(value, type);

      return `
        <div class="analysis-item">
          <span>${name}</span>
          <b>${value === null ? "--" : value}</b>
          <small>${result.level}</small>
        </div>
      `;
    }).join("");
  }
}

// ========================================
// RISK LEVEL
// ========================================

function renderRisk() {
  const items = [
    {
      name: "pH",
      value: values.ph,
      unit: "",
      type: "ph",
      normal: "6.5–8.5"
    },
    {
      name: "TDS",
      value: values.tds,
      unit: "mg/L",
      type: "tds",
      normal: "ต่ำกว่า 500"
    },
    {
      name: "ความขุ่น",
      value: values.turbidity,
      unit: "NTU",
      type: "turbidity",
      normal: "ต่ำกว่า 5"
    }
  ];

  const el = $("riskList");
  if (!el) return;

  el.innerHTML = items.map(item => {
    const result = assess(item.value, item.type);

    const color = result.risk === 2
      ? "danger"
      : result.risk === 1
        ? "warning"
        : "normal";

    return `
      <div class="risk-item ${color}">
        <div>
          <b>${item.name}</b>
          <p>${item.value === null
            ? "ยังไม่มีข้อมูล"
            : `${item.value} ${item.unit}`
          }</p>
        </div>
        <strong>${result.level}</strong>
      </div>
    `;
  }).join("");
}

// ========================================
// RECOMMENDATIONS
// ========================================

function renderRecommendations() {
  const tips = [];

  const ph = assess(values.ph, "ph");
  const tds = assess(values.tds, "tds");
  const turb = assess(values.turbidity, "turbidity");

  if (values.ph === null) {
    tips.push("รอข้อมูล pH จากเซนเซอร์");
  } else if (ph.risk) {
    tips.push("ตรวจสอบหัววัด pH และสอบเทียบก่อนวัดซ้ำ");
  } else {
    tips.push("ติดตามค่า pH อย่างต่อเนื่อง");
  }

  if (values.tds === null) {
    tips.push("รอข้อมูล TDS จากเซนเซอร์");
  } else if (tds.risk === 2) {
    tips.push("ค่า TDS สูง ควรตรวจสอบแหล่งสารละลายในน้ำ");
  } else if (tds.risk === 1) {
    tips.push("ค่า TDS เริ่มสูง ควรเก็บข้อมูลเพิ่มเติม");
  } else {
    tips.push("ติดตามค่า TDS อย่างต่อเนื่อง");
  }

  if (values.turbidity === null) {
    tips.push("รอข้อมูลความขุ่นจากเซนเซอร์");
  } else if (turb.risk === 2) {
    tips.push("ความขุ่นสูง ควรตรวจสอบและเก็บตัวอย่างน้ำ");
  } else if (turb.risk === 1) {
    tips.push("ควรติดตามการเปลี่ยนแปลงของความขุ่น");
  } else {
    tips.push("ติดตามค่าความขุ่นอย่างต่อเนื่อง");
  }

  tips.push("ควรตรวจยืนยันผลด้วยเครื่องมือมาตรฐานในห้องปฏิบัติการ");

  const el = $("recommendations");

  if (el) {
    el.innerHTML = tips.map((tip, index) => `
      <div class="panel recommendation-item">
        <span class="recommend-number">0${index + 1}</span>
        <p>${tip}</p>
      </div>
    `).join("");
  }
}

// ========================================
// HISTORY
// ========================================

function addHistory() {
  const key = JSON.stringify(values);

  if (key === lastDataKey) return;
  if (!Object.values(values).some(v => v !== null)) return;

  lastDataKey = key;

  historyData.unshift({
    time: new Date().toLocaleString("th-TH"),
    ph: format(values.ph),
    tds: format(values.tds, 0),
    turbidity: format(values.turbidity)
  });

  historyData = historyData.slice(0, 100);

  renderHistory();
}

function renderHistory() {
  const el = $("historyBody");
  if (!el) return;

  if (!historyData.length) {
    el.innerHTML = `
      <tr>
        <td colspan="4" class="empty">ยังไม่มีข้อมูล</td>
      </tr>
    `;
    return;
  }

  el.innerHTML = historyData.map(item => `
    <tr>
      <td>${item.time}</td>
      <td>${item.ph}</td>
      <td>${item.tds}</td>
      <td>${item.turbidity}</td>
    </tr>
  `).join("");
}

// ========================================
// FIREBASE REALTIME DATABASE
// ========================================

function startFirebase() {
  setConnection("กำลังเข้าสู่ระบบ");

  signInAnonymously(auth)
    .then(() => {
      setConnection("Firebase พร้อม รอข้อมูล ESP32");

      onValue(waterRef, snapshot => {
        const data = snapshot.val();

        if (!data) {
          values = {
            ph: null,
            tds: null,
            turbidity: null
          };

          renderDashboard();

          setConnection("รอข้อมูลจาก ESP32", true);
          return;
        }

        // รองรับทั้งข้อมูลแบบ sensors และข้อมูลแบบปกติ
        const source = data.sensors || data;

        values = {
          ph: toNumber(
            source.ph ?? source.pH ?? source.PH
          ),

          tds: toNumber(
            source.tds ?? source.TDS
          ),

          turbidity: toNumber(
            source.turbidity ??
            source.turb ??
            source.Turbidity
          )
        };

        renderDashboard();
        addHistory();

        setConnection(
          "รับข้อมูล Firebase แบบเรียลไทม์",
          true
        );

      }, error => {
        console.error("Database error:", error);
        setConnection("อ่านฐานข้อมูลไม่ได้ ตรวจสอบ Rules");
      });
    })
    .catch(error => {
      console.error("Firebase Auth error:", error);
      setConnection("เข้าสู่ระบบไม่สำเร็จ");
    });
}

// ========================================
// NAVIGATION
// ========================================

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;

    document.querySelectorAll(".nav").forEach(nav => {
      nav.classList.toggle("active", nav === button);
    });

    document.querySelectorAll(".page").forEach(section => {
      section.classList.toggle(
        "active",
        section.id === "page-" + page
      );
    });
  });
});

// ========================================
// REFRESH HISTORY
// ========================================

$("refreshBtn")?.addEventListener("click", () => {
  renderHistory();
  renderDashboard();
});

// ========================================
// START
// ========================================

renderDashboard();
renderHistory();
startFirebase();
