// Each entry describes the pictured factory trim. Arcade handling is authored separately.
const sport='สปอร์ตคูเป้', sedan='สปอร์ตซีดาน', suv='SUV', classic='คูเป้คลาสสิก', supercar='ซูเปอร์คาร์'
export const cars = [
  {brand:'BMW', name:'M3 Competition', short:'M3 Competition', year:2021, chassis:'G80', market:'สหรัฐฯ', type:sedan, drive:'RWD', color:0x285848, shape:'sedan', style:'m3', asset:{file:'m3-g80-medium.glb', high:'m3-g80-high.glb', low:'m3-g80-low.glb'}, speed:250, power:9.2, grip:1},
  {brand:'BMW', name:'M5 Competition', short:'M5 Competition', year:2021, chassis:'F90 LCI', market:'สหรัฐฯ', type:sedan, drive:'AWD', color:0x3e5282, shape:'sedan', style:'m5', speed:262, power:9.5, grip:1.10},
  {brand:'BMW', name:'X1 M35i xDrive', short:'X1 M35i', year:2024, chassis:'U11', market:'สหรัฐฯ', type:'คอมแพกต์ SUV', drive:'AWD', color:0xddd9cb, shape:'smallSuv', style:'x1', speed:220, power:7.2, grip:.96},
  {brand:'BMW', name:'X3 M40i', short:'X3 M40i', year:2022, chassis:'G01 LCI', market:'สหรัฐฯ', type:suv, drive:'AWD', color:0x515d67, shape:'suv', style:'x3', speed:235, power:8.2, grip:.99},
  {brand:'BMW', name:'X4 M40i', short:'X4 M40i', year:2022, chassis:'G02 LCI', market:'สหรัฐฯ', type:'คูเป้ SUV', drive:'AWD', color:0x718496, shape:'coupeSuv', style:'x4', speed:238, power:8.3, grip:1.01},
  {brand:'BMW', name:'X5 M60i xDrive', short:'X5 M60i', year:2024, chassis:'G05 LCI', market:'สหรัฐฯ', type:suv, drive:'AWD', color:0x303c47, shape:'largeSuv', style:'x5', speed:246, power:8.6, grip:.96},
  {brand:'BMW', name:'Z4 M40i', short:'Z4 M40i', year:2023, chassis:'G29 LCI', market:'สหรัฐฯ', type:'โรดสเตอร์', drive:'RWD', color:0xb9463f, shape:'roadster', style:'z4', speed:244, power:8.6, grip:1.13},
  {brand:'BMW', name:'i8 Coupe', short:'i8 Coupe', year:2019, chassis:'I12', market:'สหรัฐฯ', type:'สปอร์ตไฮบริด', drive:'AWD', color:0xa5acb4, shape:'hybrid', style:'i8', speed:239, power:9.1, grip:1.09},
  {brand:'Volkswagen', name:'Golf GTI', short:'Golf GTI', year:2022, chassis:'Mk8', market:'สหรัฐฯ', type:'แฮตช์แบ็ก', drive:'FWD', color:0xbd221f, shape:'hatch', style:'golf', speed:211, power:7.9, grip:1.01},
  {brand:'Mercedes-AMG', name:'GT S', short:'AMG GT S', year:2018, chassis:'C190', market:'สหรัฐฯ', type:sport, drive:'RWD', color:0xaeb4b7, shape:'grandTourer', style:'amg', speed:269, power:9.9, grip:1.07},
  {brand:'Ford', name:'Mustang GT', short:'Mustang GT', year:2024, chassis:'S650', market:'สหรัฐฯ', type:'มัสเซิลคาร์', drive:'RWD', color:0xd46b22, shape:'muscle', style:'mustang', speed:255, power:9.4, grip:.92},
  {brand:'Nissan', name:'GT-R T-spec', short:'GT-R T-spec', year:2024, chassis:'R35', market:'สหรัฐฯ', type:sport, drive:'AWD', color:0x4e685c, shape:'coupe', style:'gtr', speed:277, power:10, grip:1.15},
  {brand:'Mazda', name:'ɛ̃fini RX-7 Type R', short:'RX-7 Type R', year:1991, chassis:'FD3S', market:'ญี่ปุ่น', launch:true, type:sport, drive:'RWD', color:0xba2e33, shape:'rotary', style:'rx7', speed:231, power:8.4, grip:1.10},
  {brand:'Toyota', name:'Sprinter Trueno 1500 SR', short:'Trueno 1500 SR', year:1983, chassis:'AE85', market:'ญี่ปุ่น', launch:true, type:'แฮตช์แบ็กคูเป้', drive:'RWD', color:0xe0dbcd, shape:'classic', style:'ae85', speed:168, power:5.9, grip:.98},
  {brand:'Ferrari', name:'488 GTB', short:'488 GTB', year:2015, chassis:'F142M', market:'เปิดตัวทั่วโลก', launch:true, type:supercar, drive:'RWD', color:0xd4221d, shape:'supercar', style:'ferrari', speed:296, power:10.9, grip:1.18},
  {brand:'BMW', name:'M3 CS', short:'M3 CS', year:2024, chassis:'G80', market:'สหรัฐฯ', type:sedan, drive:'AWD', color:0xcfd4c1, shape:'sedan', style:'m3', trim:'m3cs', speed:286, power:10.7, grip:1.14},
  {brand:'BMW', name:'M5 CS', short:'M5 CS', year:2022, chassis:'F90 LCI', market:'สหรัฐฯ', type:sedan, drive:'AWD', color:0x4d5445, shape:'sedan', style:'m5', trim:'m5cs', speed:291, power:11, grip:1.17},
  {brand:'BMW', name:'X2 M35i xDrive', short:'X2 M35i', year:2024, chassis:'U10', market:'สหรัฐฯ', type:'คูเป้ SUV', drive:'AWD', color:0x47636b, shape:'coupeSuv', style:'x2', speed:224, power:7.5, grip:.99},
  {brand:'Ford', name:'Mustang Dark Horse', short:'Mustang Dark Horse', year:2024, chassis:'S650', market:'สหรัฐฯ', type:'มัสเซิลคาร์', drive:'RWD', color:0x324458, shape:'muscle', style:'mustang', trim:'darkHorse', speed:269, power:10, grip:1.07},
  {brand:'Nissan', name:'GT-R NISMO', short:'GT-R NISMO', year:2024, chassis:'R35', market:'สหรัฐฯ', type:sport, drive:'AWD', color:0xd6d9db, shape:'coupe', style:'gtr', trim:'nismo', speed:290, power:10.9, grip:1.23},
  {brand:'Mazda', name:'RX-7 Spirit R Type A', short:'RX-7 Spirit R Type A', year:2002, chassis:'FD3S', market:'ญี่ปุ่น', launch:true, type:sport, drive:'RWD', color:0x7a8386, shape:'rotary', style:'rx7', trim:'spiritR', speed:247, power:9.1, grip:1.16},
  {brand:'Toyota', name:'Corolla Levin 1500 SE', short:'Levin 1500 SE', year:1983, chassis:'AE85', market:'ญี่ปุ่น', launch:true, type:classic, drive:'RWD', color:0xb96d42, shape:'classic', style:'ae85', trim:'levin', speed:168, power:5.9, grip:.98},
  {brand:'Ferrari', name:'488 Pista', short:'488 Pista', year:2018, chassis:'F142MVS', market:'เปิดตัวทั่วโลก', launch:true, type:supercar, drive:'RWD', color:0xd22925, shape:'supercar', style:'ferrari', trim:'pista', speed:307, power:11.7, grip:1.24}
]
export const carName=car=>car.brand+' '+car.name
export const carIdentifier=car=>car.year+' · '+car.chassis
export const modelYearLabel=car=>(car.launch?'ปีเปิดตัว ':'ปีรุ่น ')+car.year+' · '+car.chassis+' · '+car.market

