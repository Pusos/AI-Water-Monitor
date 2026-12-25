# AI Water Monitor — คู่มือติดตั้ง (ไม่ใช้ Replit)

## ภาพรวม
- เว็บไซต์: HTML/CSS/JavaScript เปิดโฮสต์ฟรีด้วย GitHub Pages
- ฐานข้อมูล: Firebase Realtime Database (แผน Spark ฟรี)
- บอร์ด: ESP32 ส่งข้อมูลผ่าน HTTPS
- เว็บไซต์อ่านข้อมูลล่าสุดและประวัติทุก 10 วินาที
- เซนเซอร์ที่ไม่มีข้อมูลแสดง `--`

## 1) สร้าง Firebase
1. เข้า https://console.firebase.google.com/ แล้วสร้าง Project
2. ไปที่ Build → Realtime Database → Create Database
3. เลือกตำแหน่งฐานข้อมูลและเริ่มในโหมด locked
4. ไปที่ Project settings → General → Your apps → เพิ่ม Web app แล้วคัดลอก `apiKey`
5. ไปที่ Authentication → Sign-in method → เปิด Anonymous
6. ไปที่ Realtime Database → Rules แล้ววางเนื้อหาจาก `firebase.rules.json` และกด Publish

กฎนี้เปิดให้อ่านข้อมูลได้ แต่การเขียนต้องผ่านบัญชีที่ล็อกอินแล้ว (ESP32 ใช้ Anonymous Auth) อย่างไรก็ตามผู้ใช้ทั่วไปยังสามารถสมัคร Anonymous ได้ จึงควรใช้กับโครงงาน/ข้อมูลทดลองเท่านั้น อย่าใส่ข้อมูลส่วนตัวหรือข้อมูลสำคัญ

## 2) ตั้งค่าเว็บไซต์
เปิด `app.js` แล้วแก้บรรทัด:
`const FIREBASE_DATABASE_URL = "ใส่_DATABASE_URL_ของคุณ";`
เป็น URL จาก Realtime Database เช่น `https://ชื่อโปรเจกต์-default-rtdb.firebaseio.com`
จากนั้นอัปโหลดไฟล์ `index.html`, `style.css`, `app.js` ไปยัง GitHub repository

## 3) เปิด GitHub Pages
1. สร้าง repository ใหม่บน GitHub
2. อัปโหลด 3 ไฟล์เว็บไซต์ไว้ที่ root ของ repository
3. เข้า Settings → Pages
4. ที่ Build and deployment เลือก Deploy from a branch
5. เลือก branch `main` และ folder `/ (root)` แล้ว Save
6. รอ GitHub แสดง URL เว็บไซต์ (รูปแบบ `https://ชื่อผู้ใช้.github.io/ชื่อ-repo/`)

## 4) ตั้งค่า ESP32
1. ติดตั้ง ArduinoJson Library ใน Arduino IDE
2. เปิด `esp32/esp32_sender.ino`
3. กรอก Wi-Fi, Firebase Web API Key และ Database URL
4. เลือกบอร์ด ESP32 และพอร์ตให้ถูกต้อง แล้ว Upload
5. เปิด Serial Monitor ที่ 115200 baud เพื่อตรวจข้อความสถานะ

โค้ดตัวอย่างนี้ส่งค่า ADC ของเซนเซอร์ความขุ่นไว้ใน `turbidity_adc` และตั้ง `turbidity` เป็น null เพราะยังไม่แปลง/สอบเทียบเป็น NTU หน้าเว็บจึงแสดง `--` ในช่อง NTU อย่างถูกต้อง เมื่อมีค่า pH/TDS จริง ให้แทน `null` ด้วยค่าตัวเลขและเพิ่มการสอบเทียบตามคู่มือเซนเซอร์

## 5) รูปแบบข้อมูลที่เว็บไซต์อ่าน
เส้นทาง `/readings/latest.json` และ `/readings/history.json`:
```json
{
  "timestamp": "2026-12-24T12:00:00.000Z",
  "ph": null,
  "tds": null,
  "turbidity": null,
  "turbidity_adc": 1840,
  "device": "ESP32"
}
```
ใช้ timestamp แบบ ISO 8601 ที่มีวันเวลาแน่นอน เพื่อให้ระบบแสดงสถานะออนไลน์/ออฟไลน์ถูกต้อง

## หมายเหตุสำคัญ
- ตัวอย่าง ESP32 ใช้ `setInsecure()` เพื่อให้ทดสอบ TLS ได้ง่าย ซึ่งไม่เหมาะกับระบบจริงที่ต้องการความปลอดภัยสูง
- หาก Firebase URL หรือกฎฐานข้อมูลผิด เว็บไซต์จะไม่สามารถอ่านข้อมูลได้
- เกณฑ์ pH 6.5–8.5, TDS 500/1000 mg/L และความขุ่น 5/10 NTU เป็นเกณฑ์คัดกรองเบื้องต้นในโครงงาน ไม่ใช่การรับรองมาตรฐานน้ำดื่ม
- ห้ามนำค่า ADC ไปแสดงเป็น NTU โดยไม่สอบเทียบกับเครื่องมือมาตรฐาน
