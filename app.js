// ตั้งค่า Firebase ในส่วนนี้ก่อนใช้งานจริง (ดู README)
const FIREBASE_DATABASE_URL = "https://ai-water-monitor-default-rtdb.asia-southeast1.firebasedatabase.app";
const POLL_MS = 10000;
let latest = null, history = [];

const $ = id => document.getElementById(id);
document.querySelectorAll(".nav").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".nav").forEach(x => x.classList.remove("active"));
  document.querySelectorAll(".page").forEach(x => x.classList.remove("active"));
  btn.classList.add("active"); $("page-" + btn.dataset.page).classList.add("active");
}));
function fmt(v, digits=2){return v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? "--" : Number(v).toFixed(digits).replace(/\.?0+$/,"");}
function timeOf(x){const d=new Date(x?.timestamp || x?.time || Date.now());return isNaN(d)? "—":d.toLocaleString("th-TH");}
function classify(key,v){
  if(v===null || v===undefined || !Number.isFinite(Number(v))) return ["ไม่มีข้อมูล",""];
  v=Number(v);
  if(key==="ph") return v<6.5||v>8.5?["นอกช่วง","bad"]:["ปกติ","good"];
  if(key==="tds") return v>=1000?["อันตราย","bad"]:v>=500?["เฝ้าระวัง","warn"]:["ปกติ","good"];
  return v>=10?["อันตราย","bad"]:v>=5?["เฝ้าระวัง","warn"]:["ปกติ","good"];
}
function evaluate(data){
  const vals=[["ph","pH",data.ph],["tds","TDS",data.tds],["turbidity","ความขุ่น",data.turbidity]];
  const known=vals.filter(x=>x[2]!==null&&x[2]!==undefined&&Number.isFinite(Number(x[2])));
  const states=known.map(x=>classify(x[0],x[2])[1]);
  const overall=states.includes("bad")?"อันตราย":states.includes("warn")?"เฝ้าระวัง":known.length?"ปกติตามค่าที่ตรวจวัด":"รอรับข้อมูล";
  return {vals,known,overall};
}
function render(data){
  latest=data; const e=evaluate(data), offline=!data.timestamp || Date.now()-new Date(data.timestamp).getTime()>60000;
  $("connection").className="status "+(offline?"offline":"online");
  $("connection").textContent=offline?"● ออฟไลน์ / ข้อมูลเก่า":"● เชื่อมต่อแล้ว";
  $("sensorStatus").textContent=offline?"ไม่ได้รับข้อมูลล่าสุด":"กำลังรับข้อมูล";
  $("sensorDot").style.background=offline?"#d58b45":"#29b77b";
  $("lastUpdated").textContent=timeOf(data); $("updatedText").textContent=timeOf(data);
  $("overallText").textContent=offline?"รอรับข้อมูลล่าสุด":e.overall;
  $("overallSub").textContent=e.known.length?`มีข้อมูล ${e.known.length} จาก 3 รายการ · ประเมินจากค่าที่ได้รับเท่านั้น`:"กรุณาตรวจสอบการเชื่อมต่อ ESP32";
  $("phValue").textContent=fmt(data.ph); $("tdsValue").textContent=fmt(data.tds,0); $("turbidityValue").textContent=fmt(data.turbidity);
  [["ph","phState"],["tds","tdsState"],["turbidity","turbidityState"]].forEach(([k,id])=>$(id).textContent=classify(k,data[k])[0]);
  $("analysisText").textContent=e.known.length?`ผลคัดกรองเบื้องต้น: ${e.overall} โดยมีข้อมูล ${e.known.map(x=>x[1]).join(", ")} เท่านั้น ระบบจะไม่สรุปแทนค่าที่ไม่มีข้อมูล`:"ยังไม่มีข้อมูลจากเซนเซอร์";
  $("analysisValues").innerHTML=e.vals.map(x=>`<div><b>${x[1]}</b><br>${fmt(x[2])}</div>`).join("");
  $("riskList").innerHTML=e.vals.map(x=>{let s=classify(x[0],x[2]);return `<div class="risk-card"><b>${x[1]}</b><strong>${fmt(x[2])}</strong><span class="risk-pill ${s[1]}">${s[0]}</span></div>`}).join("");
  const rec=[];
  if(data.ph!=null && (data.ph<6.5||data.ph>8.5))rec.push("ค่า pH อยู่นอกช่วงคัดกรอง 6.5–8.5 ควรเก็บตัวอย่างตรวจซ้ำและตรวจสอบแหล่งที่มาของน้ำ");
  if(data.tds>=1000)rec.push("ค่า TDS ตั้งแต่ 1,000 mg/L ควรเฝ้าระวังและส่งตัวอย่างตรวจเพิ่มเติม");
  else if(data.tds>=500)rec.push("ค่า TDS ตั้งแต่ 500 mg/L ควรติดตามแนวโน้มและตรวจสอบแหล่งน้ำ");
  if(data.turbidity>=10)rec.push("ค่าความขุ่นตั้งแต่ 10 NTU ควรตรวจสอบตะกอนและเก็บตัวอย่างเพื่อวิเคราะห์เพิ่มเติม");
  else if(data.turbidity>=5)rec.push("ค่าความขุ่นตั้งแต่ 5 NTU ควรติดตามการเปลี่ยนแปลงของความขุ่น");
  if(!e.known.length)rec.push("ยังไม่มีค่าที่ใช้ประเมิน กรุณาตรวจสอบเซนเซอร์และการเชื่อมต่อ");
  if(e.known.length && !rec.length)rec.push("ค่าที่มีอยู่ยังไม่เกินเกณฑ์คัดกรองเบื้องต้น ควรตรวจวัดต่อเนื่องและยืนยันด้วยการตรวจมาตรฐาน");
  $("recommendations").innerHTML=rec.map(t=>`<div class="panel">${t}</div>`).join("");
}
function renderHistory(items){
  const rows=items.slice().sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp)).slice(0,100);
  $("historyBody").innerHTML=rows.length?rows.map(x=>`<tr><td>${timeOf(x)}</td><td>${fmt(x.ph)}</td><td>${fmt(x.tds,0)}</td><td>${fmt(x.turbidity)}</td></tr>`).join(""):'<tr><td colspan="4" class="empty">ยังไม่มีข้อมูล</td></tr>';
}
async function refresh(){
  if(!FIREBASE_DATABASE_URL.startsWith("https://")){$("footerStatus").textContent="กรุณาตั้งค่า Firebase ใน app.js";return;}
  try{
    const [a,b]=await Promise.all([
      fetch(`${FIREBASE_DATABASE_URL}/readings/latest.json`),
      fetch(`${FIREBASE_DATABASE_URL}/readings/history.json`)
    ]);
    if(!a.ok||!b.ok)throw new Error("Firebase ตอบกลับ "+a.status);
    const latestData=await a.json(), hist=await b.json();
    if(latestData){render(latestData);$("footerStatus").textContent="เชื่อมต่อ Firebase แล้ว";}
    else {$("footerStatus").textContent="เชื่อมต่อแล้ว แต่ยังไม่มีข้อมูล";}
    history=hist?Object.values(hist):[];renderHistory(history);
  }catch(err){$("connection").className="status offline";$("connection").textContent="● เชื่อมต่อไม่ได้";$("footerStatus").textContent="เกิดข้อผิดพลาด: "+err.message;}
}
$("refreshBtn").addEventListener("click",refresh);
render({ph:null,tds:null,turbidity:null,timestamp:null});
refresh();setInterval(refresh,POLL_MS);
