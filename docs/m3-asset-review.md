# BMW M3 Competition G80 asset review

สถานะ **นำเข้าโมเดลจริงเรียบร้อยแล้ว (High / Medium / Low)** สำหรับ BMW M3 Competition G80 ปีรุ่น 2021 โดยใช้ไฟล์ต้นฉบับ `bmw_m3_competition_g80.glb` จาก [SLB (`Sloftm_Carz`) บน Sketchfab](https://sketchfab.com/3d-models/bmw-m3-competition-g80-0550ac4d2a3846b3bb75370eb8ef84c1) ภายใต้สัญญาอนุญาต [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (ข้อมูลใน GLB header ระบุ `author: SLB`, `license: CC-BY-4.0`)

## เทียบสัดส่วนกับสเปกผู้ผลิต

ข้อมูลอ้างอิงจากผู้ผลิตสำหรับรถตลาดสหรัฐฯ [BMW North America](https://newsroom.bmwgroup.com/americas/the-new-2021-bmw-m3-sedan-and-m4-coupe):

| ขนาด | สเปก BMW | โมเดลหลัง Normalize | ค่าต่าง |
| --- | --- | --- | --- |
| ความยาว | 189.1 นิ้ว (4.803 ม.) | 4.8071 ม. | +0.0041 ม. (+4.1 มม.) |
| ความกว้างรวมกระจกมองข้าง | 81.4 นิ้ว (2.068 ม.) | 2.0525 ม. | -0.0155 ม. (-15.5 มม.) |
| ความสูง | 56.4 นิ้ว (1.433 ม.) | 1.4596 ม. | +0.0266 ม. (+26.6 มม.) |
| ระยะฐานล้อ | 112.5 นิ้ว (2.857 ม.) | 2.8570 ม. | 0.0000 ม. |

## ไฟล์ที่ผลิตและนำเข้าเกม (`dist/assets/vehicles/`)

| ระดับ LOD | ไฟล์ | ขนาด | Texture Limit | Compression | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| High | `m3-g80-high.glb` | 1.93 MB (1,927,868 B) | 4096 px | Meshopt + WebP | `54483cdc...e062309` |
| Medium | `m3-g80-medium.glb` | 1.44 MB (1,438,788 B) | 2048 px | Meshopt + WebP | `1cc72591...dbb26cf` |
| Low | `m3-g80-low.glb` | 1.24 MB (1,239,520 B) | 2048 px | Meshopt + WebP | `74e27bf5...97b05c39` |

หมายเหตุ: โมเดลต้นฉบับมี 1,628,914 สามเหลี่ยม ผ่านการแยกชิ้น `Body`, `CabinGlass`, `Interior`, `Headlight_L/R`, `Taillight_L/R` และแยก `tire` / `rim` / `disc` / `caliper` ครบทั้ง 4 มุม (`FL/FR/RL/RR`) เพื่อให้ล้อหน้าเลี้ยวและล้อทั้ง 4 หมุนแยกจากคาลิเปอร์ได้จริงใน Three.js และปรับปรุงวัสดุ Clearcoat/กระจกใส/ไฟท้ายผ่าน Blender 4.5.3 LTS + `scripts/prepare-vehicle.py`

> [!NOTE]
> สัญญาอนุญาต [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) อนุญาตให้ดัดแปลงและเผยแพร่ต่อพร้อมระบุเครดิตผู้สร้าง (ระบุไว้แล้วใน `ASSET_CREDITS.md` และ glTF extras) ทั้งนี้รถ BMW M3 มีเครื่องหมายการค้าของผู้ผลิตรถยนต์จริง หากนำไปเผยแพร่ในเชิงพาณิชย์ควรตรวจสอบสิทธิ์เครื่องหมายการค้าเพิ่มเติมตามความเหมาะสม

## ไฟล์ที่ตรวจสอบ

| แหล่ง | สิ่งที่ยืนยันได้ |
| --- | --- |
| [BMW M3 Competition G80 ของ Sloftm_Carz](https://sketchfab.com/3d-models/bmw-m3-competition-g80-0550ac4d2a3846b3bb75370eb8ef84c1) | หน้าโมเดลระบุรุ่นปี 2021 และ CC BY ข้อมูลผู้ให้บริการระบุ 1,630,102 หน้า การขอไฟล์จากช่องทางดาวน์โหลดทางการตอบ HTTP 401 จึงยังตรวจผิวรถ ห้องโดยสาร โหนดล้อ หรือที่มาของชิ้นส่วนในไฟล์ไม่ได้ |
| [BMW M3 (G80) ของ Cherk](https://sketchfab.com/3d-models/e7d8be35e2f34b7f84e0543fff7fda27) | คำอธิบายของผู้สร้างระบุว่าโมเดลไม่มีห้องโดยสาร |
| [BMW M3 Competition G80 บน Blendkit](https://www.blendkit.com/asset-gallery-detail/291ec023-52c0-48f5-aaf5-cf4964c76ad3/) | ระบุ Full Plan และ Royalty Free ยังไม่ได้รับไฟล์หรือยืนยันสิทธิ์เผยแพร่ GLB แยกไฟล์ในรีโปนี้ [เงื่อนไข Blendkit](https://www.blendkit.com/docs/licenses/) |

เก็บไฟล์ต้นฉบับ หลักฐานสิทธิ์เผยแพร่แบบเว็บ ชื่อผู้สร้าง และ URL แหล่งที่มาไว้ด้วยกัน ตรวจที่มาของงานปั้นก่อนจัดจำหน่าย ใบอนุญาตในรายการประกาศยังไม่ยืนยันว่าเจ้าของบัญชีเป็นผู้สร้างชิ้นส่วนทั้งหมด

## เตรียมไฟล์ใน Blender

ต้องมี Blender 4.5 และติดตั้ง npm dependencies ของโปรเจกต์แล้ว กรอกชื่อวัตถุจาก Outliner ลงใน manifest ตาม [ตัวอย่าง](m3-source.example.json) แล้วชี้ไปยังไฟล์ต้นฉบับที่ได้รับสิทธิ์ รูปแบบที่รองรับคือ `.blend`, `.fbx`, `.glb` และ `.gltf`

```powershell
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/prepare-vehicle.py -- --source path/to/m3.blend --manifest path/to/m3-source.json --out .npm-cache/m3-review
```

เครื่องมือคัดลอกเฉพาะ mesh จากไฟล์ต้นฉบับ จัดสเกลจากฐานล้อ แยกจานเบรกกับยางและแม็กจากคาลิเปอร์ แล้วส่งออก GLB ที่บีบอัดด้วย Meshopt เป็น High, Medium และ Low พื้นผิว High จำกัดที่ 4K และ Medium/Low ที่ 2K ตามความละเอียดต้นฉบับ แฟ้มตรวจรับมีภาพ PNG ด้านหน้า ด้านหลัง ด้านข้าง มุม 45 องศา และ `review.json` ซึ่งระบุขนาดจริง เวลาเตรียม และ hash ของไฟล์ เครื่องมือเก็บผลในโฟลเดอร์ตรวจรับและปฏิเสธไฟล์ที่ตรงกับ GLB รุ่นเดิม

## เกณฑ์ก่อนนำเข้าเกม

1. เทียบสี่มุมกับภาพจริง ตรวจเส้นหลังคา กันชน ซุ้มล้อ และแนวฝากระโปรง ตรวจไฟสามมิติและห้องโดยสารผ่านกระจกในไฟล์ต้นฉบับ
2. ตรวจไฟล์ที่บีบอัดแล้วในโชว์รูมและขณะขับ ล้อหน้าต้องเลี้ยวแยก ยางและจานเบรกหมุนได้ คาลิเปอร์อยู่กับชุดเลี้ยว
3. บันทึก screenshot และวัดเวลาโหลดครั้งแรก เวลาโหลดจากแคช และ FPS ใน Browser จริง โดยระบุเครื่อง ความละเอียด พรีเซ็ต และเส้นทางทดสอบ
4. หลังผ่านการตรวจ ให้ใส่ GLB ที่ผ่านใน `dist/assets/vehicles/` แล้วชี้รายการ G80 ใน `src/car-roster.js` ด้วย `asset: { file: 'm3-g80-medium.glb', high: 'm3-g80-high.glb', low: 'm3-g80-low.glb' }`
5. ทดสอบรายการรถครบ 23 คัน การเข้าโชว์รูม การขับ เมนู และรัน `npm run build` ก่อนขยายผลไปยังรุ่นอื่น

