# Coastline Drive

เกมขับรถชมวิว 3D เล่นในเบราว์เซอร์ เลือกรถจากโรงรถแล้วออกสำรวจเมือง ถนนเลียบทะเลสาบ และทางขึ้นจุดชมวิวได้อิสระ

## เปิดเล่น

เปิดผ่านเซิร์ฟเวอร์ในเครื่องด้วย `npm start` แล้วเข้า `http://127.0.0.1:4173/` หลังแก้ไฟล์ใน `src` ให้รัน `npm install` ตอนตั้งค่าโปรเจกต์ครั้งแรก แล้วรัน `npm run build` เพื่ออัปเดตตัวเกม

| ปุ่ม | การควบคุม |
| --- | --- |
| W / ↑ | เร่ง |
| S / ↓ | เบรกและถอย |
| A D / ← → | เลี้ยว |
| Space | เบรกมือ |
| C | สลับกล้องตามท้าย มุมกว้าง และฝากระโปรง |
| M | เปิดแผนที่และเลือกจุดหมาย |
| R | กลับมาที่ถนน |
| Esc | พักเกม |

บนมือถือใช้ปุ่มสัมผัสบนจอ เปิดเสียงเครื่องยนต์จากปุ่มลำโพง

## โรงรถ

เลือกรถได้ 23 คันและค้นได้ด้วยชื่อ ปี หรือรหัสตัวถัง กด **ดูโมเดล 3D** เพื่อหมุนและซูม โมเดลชุดเดียวกันใช้ในฉากขับรถ

| รถ | ปี | รหัสตัวถัง | ประเภทปี |
| --- | --- | --- | --- |
| [BMW M3 Competition](https://www.press.bmwgroup.com/usa/article/detail/T0317577EN_US/the-new-2021-bmw-m3-sedan-and-m4-coupe) | 2021 | G80 | ปีรุ่น สหรัฐฯ |
| [BMW M5 Competition](https://www.press.bmwgroup.com/usa/photo/compilation/T0309541EN_US/the-new-2021-bmw-m5-sedan) | 2021 | F90 LCI | ปีรุ่น สหรัฐฯ |
| [BMW X1 M35i xDrive](https://www.press.bmwgroup.com/usa/article/detail/T0422247EN_US/the-bmw-x1-m35i-xdrive) | 2024 | U11 | ปีรุ่น สหรัฐฯ |
| [BMW X3 M40i](https://www.press.bmwgroup.com/usa/article/detail/T0334902EN_US/the-new-bmw-x3-and-the-new-bmw-x4) | 2022 | G01 LCI | ปีรุ่น สหรัฐฯ |
| [BMW X4 M40i](https://www.press.bmwgroup.com/usa/article/detail/T0334902EN_US/the-new-bmw-x3-and-the-new-bmw-x4) | 2022 | G02 LCI | ปีรุ่น สหรัฐฯ |
| [BMW X5 M60i xDrive](https://www.press.bmwgroup.com/usa/article/detail/T0408460EN_US/the-2024-bmw-x5-and-x6) | 2024 | G05 LCI | ปีรุ่น สหรัฐฯ |
| [BMW Z4 M40i](https://www.press.bmwgroup.com/usa/article/detail/T0404166EN_US/the-2023-bmw-z4-roadster%3A-pure-driving-pleasure) | 2023 | G29 LCI | ปีรุ่น สหรัฐฯ |
| [BMW i8 Coupe](https://www.press.bmwgroup.com/usa/photo/compilation/T0276421EN_US/the-first-ever-2019-bmw-i8-roadster-and-new-2019-bmw-i8-coupe) | 2019 | I12 | ปีรุ่น สหรัฐฯ |
| [Volkswagen Golf GTI](https://media.vw.com/assets/documents/original/14668-2022GolfGTIreleaseFINAL.pdf) | 2022 | Mk8 | ปีรุ่น สหรัฐฯ |
| [Mercedes-AMG GT S](https://www.mbusa.com/content/dam/mb-nafta/us/brochures/pdf/MY18-AMG-GT-Family.pdf) | 2018 | C190 | ปีรุ่น สหรัฐฯ |
| [Ford Mustang GT](https://media.ford.com/content/dam/fordmedia/North%20America/US/2022/09/14/2024-mustang-technical-specifications.pdf) | 2024 | S650 | ปีรุ่น สหรัฐฯ |
| [Nissan GT-R T-spec](https://usa.nissannews.com/en-US/releases/2024-nissan-gt-r-press-kit) | 2024 | R35 | ปีรุ่น สหรัฐฯ |
| [Mazda ɛ̃fini RX-7 Type R](https://www2.mazda.com/en/100th/cars/detail_025_rx7.html) | 1991 | FD3S | ปีเปิดตัว |
| [Toyota Sprinter Trueno 1500 SR](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60009032/index.html) | 1983 | AE85 | ปีเปิดตัว |
| [Ferrari 488 GTB](https://www.ferrari.com/en-EN/auto/488-gtb) | 2015 | F142M | ปีเปิดตัว |
| [BMW M3 CS](https://newsroom.bmwgroup.com/americas/the-bmw-m3-cs-lighter-stronger-faster) | 2024 | G80 | ปีรุ่น สหรัฐฯ |
| [BMW M5 CS](https://www.press.bmwgroup.com/usa/article/detail/T0325006EN_US/the-new-bmw-m5-cs) | 2022 | F90 LCI | ปีรุ่น สหรัฐฯ |
| [BMW X2 M35i xDrive](https://www.press.bmwgroup.com/usa/article/detail/T0437576EN_US/the-all-new-2024-bmw-x2) | 2024 | U10 | ปีรุ่น สหรัฐฯ |
| [Ford Mustang Dark Horse](https://media.ford.com/content/dam/fordmedia/North%20America/US/2022/09/14/2024-mustang-technical-specifications.pdf) | 2024 | S650 | ปีรุ่น สหรัฐฯ |
| [Nissan GT-R NISMO](https://usa.nissannews.com/en-US/releases/2024-nissan-gt-r-press-kit) | 2024 | R35 | ปีรุ่น สหรัฐฯ |
| [Mazda RX-7 Spirit R Type A](https://newsroom.mazda.com/en/publicity/release/2002/200203/0325e.html) | 2002 | FD3S | ปีเปิดตัว |
| [Toyota Corolla Levin 1500 SE](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60003763/index.html) | 1983 | AE85 | ปีเปิดตัว |
| [Ferrari 488 Pista](https://www.ferrari.com/en-EN/auto/488-pista) | 2018 | F142MVS | ปีเปิดตัว |

โมเดลภายนอกและห้องโดยสารสร้างจากภาพรถอ้างอิงสำหรับเกมบนเว็บ ค่าการขับตั้งให้เหมาะกับเกม

## กราฟิกและโมเดลรถ

รัน `npm start` แล้วเปิด `http://127.0.0.1:4173/` เพื่อให้เบราว์เซอร์โหลด GLB และ HDRI ผ่าน HTTP เมื่อเปิด `dist/index.html` โดยตรง เกมจะใช้โมเดลสำรองในตัว

| คุณภาพกราฟิก | การแสดงผล |
| --- | --- |
| สูง | HDRI, เงานุ่ม, ambient occlusion แบบครึ่งความละเอียด, bloom เฉพาะไฮไลต์, ไฟล์ M3 รายละเอียดสูง |
| ปานกลาง | HDRI และเงานุ่ม ใช้ GLB รุ่นมาตรฐาน |
| ต่ำ | ลดความละเอียดการเรนเดอร์ ใช้เงาสัมผัสแบบเบาและแสงแวดล้อมในตัว |

เปลี่ยนการตั้งค่าได้ที่โรงรถหรือเมนูพักเกม การตั้งค่าแสงและความละเอียดมีผลทันที ส่วนไฟล์รายละเอียดสูงของ M3 จะถูกเลือกเมื่อเปิดโชว์รูมหรือเริ่มขับครั้งถัดไป

GLB ทั้ง 24 ไฟล์รวมประมาณ 7.4 MiB เกมโหลดเฉพาะรถที่ใช้และภาพตัวอย่างที่เลื่อนมาถึง แคชแชร์ geometry และวัสดุระหว่างตัวอย่าง พร้อมล้างทรัพยากรที่ไม่ได้ใช้งานเมื่อเกินงบแคช วัสดุใช้ detail texture แบบ mipmap ร่วมกัน

- `npm run build` อัปเดตบันเดิลเว็บจากไฟล์ต้นฉบับ
- `npm run assets:vehicles` ส่งออกและบีบอัดโมเดลรถทั้งหมด ใช้ `npm run assets:vehicles -- m3` เพื่ออัปเดตเฉพาะรถอ้างอิง
- `npm run test:vehicles` ตรวจไฟล์ GLB ขนาดตัวถัง ตำแหน่งล้อ การแชร์แคช และการใช้โมเดลสำรอง

### นำเข้าโมเดลรถ

วางไฟล์ GLB หรือ glTF ที่มีสิทธิ์ใช้งานไว้ใน `dist/assets/vehicles/` แล้วกำหนด `asset: { file: 'example.glb', yaw: 0 }` ในรายการรถเมื่อใช้ชื่อไฟล์ที่ต่างจากคีย์เดิม สามารถกำหนด `high` เป็นไฟล์รายละเอียดสูง และ `yaw` เป็นองศาที่หมุนรถเข้าสู่แกนด้านหน้า +Z โมเดลใช้ +Y ขึ้นและ +X เป็นด้านซ้าย ตัวโหลดปรับระยะฐานล้อ จุดสัมผัสพื้น และความสูงใต้ท้องรถจากข้อมูลของรุ่นนั้น

ตั้งชื่อโหนดหมุนล้อ `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` ใส่ล้อใต้ `Axle_*` ของแต่ละมุมรถเมื่อมีคาลิเปอร์หรือชิ้นส่วนที่ต้องเลี้ยวตามแต่หมุนแยกจากยาง เก็บชื่อโหนดไว้เมื่อบีบอัดด้วย meshoptimizer ไฟล์ที่ขาดหรือจัดโครงล้อไม่ได้จะใช้โมเดลสำรอง

ดูที่มาและสิทธิ์ของไฟล์ใน [Asset credits](ASSET_CREDITS.md)

## โครงสร้าง

- `src/app.js` หน้าจอโรงรถ แผนที่ และอินพุต
- `src/car-roster.js` รายชื่อ ปีรุ่น รหัสตัวถัง และค่าการขับ
- `src/vehicle-assets.js` โหลด แคช และปรับตำแหน่งรถจาก GLB/glTF
- `src/render-quality.js` การจัดแสง HDRI เงา และตัวเลือกกราฟิก
- `src/showroom.js` ภาพตัวอย่างและกล้องโชว์รูม
- `src/cars.js` โมเดลต้นฉบับสำหรับส่งออกและใช้สำรอง
- `src/vehicle-profiles.js` สัดส่วนรถรายรุ่น
- `src/vehicle-surfaces.js` ตัวถังและกระจก
- `src/vehicle-trim.js` กระจังหน้า ไฟ และรายละเอียดภายนอก
- `src/drive.js` การขับ กล้อง และเสียง
- `src/world.js` ถนน ภูมิประเทศ และฉาก
- `dist/` เกมพร้อมเปิดเล่น
