import {cars,carName,carIdentifier,modelYearLabel} from './car-roster.js'
import {vehiclePreview,orbitViewer} from './showroom.js'
import {acquireVehicle} from './vehicle-assets.js'
import {destinations,lakeFactor,mapBounds,routes} from './world.js'
import {createDrive} from './drive.js'

const $=id=>document.getElementById(id)
const menu=$('garage-screen')
const screen=$('drive-screen')
const mapDialog=$('map-dialog')
const pauseDialog=$('pause-dialog')
const graphicsDialog=$('graphics-dialog')
const qualityKeys=['low','medium','high']
let quality=readQuality()
const startButton=$('start-drive')
const carList=$('car-list')
const heroCar=$('hero-car')
const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
const drivetrain={RWD:'ขับเคลื่อนล้อหลัง',FWD:'ขับเคลื่อนล้อหน้า',AWD:'ขับเคลื่อนสี่ล้อ'}
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const visibleCars=cars.map((_,i)=>i)
let filteredCars=visibleCars
let selected=readChoice('coastline-car',cars.length)
let spawn=readChoice('coastline-start',destinations.length)
let drive,driving=false,toastTimer,preview
const previews=new Map()
let starting=false
let previewTimer
let thumbnailObserver

function readQuality(){
  try{
    const value=localStorage.getItem('coastline-graphics')
    return qualityKeys.includes(value)?value:'medium'
  }catch{return 'medium'}
}

function readChoice(key,length){
  try{
    const value=Number(localStorage.getItem(key))
    return Number.isInteger(value)&&value>=0&&value<length?value:0
  }catch{return 0}
}

function saveChoice(key,value){
  try{localStorage.setItem(key,String(value))}catch{/* Storage may be unavailable for local files. */}
}

function notify(label){
  const target=driving?$('game-toast'):$('menu-message')
  clearTimeout(toastTimer)
  $('game-toast').hidden=true
  $('menu-message').hidden=true
  target.textContent=label
  target.hidden=false
  toastTimer=setTimeout(()=>{target.hidden=true},2200)
}

function fallbackPreview(car,canvas){
  canvas.width=690
  canvas.height=390
  const ctx=canvas.getContext('2d')
  const shade='#'+car.color.toString(16).padStart(6,'0')
  const tall=car.shape.toLowerCase().includes('suv')
  const roof=tall?99:131
  const wedge=car.shape==='supercar'||car.shape==='roadster'
  const shape=(fill,points)=>{
    ctx.fillStyle=fill
    ctx.beginPath()
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    ctx.closePath()
    ctx.fill()
  }
  const ellipse=(x,y,rx,ry,fill)=>{
    ctx.fillStyle=fill
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
    ctx.fill()
  }
  ellipse(353,284,235,17,'#0006')
  shape(shade,[[120,221],[158,201],[256,181],[wedge?338:308,roof+13],[423,roof],[499,roof+44],[555,208],[580,247],[562,264],[151,266],[119,249]])
  shape('#b6d3d0',[[268,184],[wedge?344:314,roof+17],[416,roof+8],[412,roof+49]])
  shape('#63848b',[[426,roof+9],[487,roof+43],[477,roof+49],[421,roof+48]])
  shape('#181f23',[[147,246],[275,237],[556,245],[560,256],[153,262]])
  shape('#e0eded',[[126,225],[187,214],[201,220],[129,237]])
  shape('#fe6857',[[523,213],[555,212],[562,220],[524,227]])
  for(const x of [222,484]){
    ellipse(x,258,32,32,'#161919')
    ellipse(x,258,21,21,'#9c9e96')
    ellipse(x,258,13,13,'#464b48')
    ellipse(x,258,5,5,'#c0c0b6')
  }
}

function renderThumbnail(index){
  if(previews.has(index)) return previews.get(index)
  const car=cars[index]
  const task=(async()=>{
    if(preview===undefined){
      try{preview=vehiclePreview()}catch{preview=null}
    }
    const thumbnail=document.createElement('canvas')
    const instance=preview
    clearTimeout(previewTimer)
    try{
      if(instance) await instance.draw(car,thumbnail,quality)
      else fallbackPreview(car,thumbnail)
    }catch{
      fallbackPreview(car,thumbnail)
    }
    if(instance&&preview===instance){
      clearTimeout(previewTimer)
      previewTimer=setTimeout(()=>{
        if(preview===instance){preview.dispose();preview=undefined}
      },20000)
    }
    const blob=await new Promise(resolve=>thumbnail.toBlob(resolve,'image/webp',.89))
    const picture=blob?URL.createObjectURL(blob):thumbnail.toDataURL('image/png')
    const photo=carList.children[index]?.querySelector('img')
    if(photo) photo.src=picture
    return picture
  })()
  previews.set(index,task)
  return task
}

function prepareCars(){
  const fragment=document.createDocumentFragment()
  cars.forEach((car,index)=>{
    const button=document.createElement('button')
    button.className='car-card'
    button.type='button'
    button.setAttribute('aria-pressed','false')
    button.setAttribute('aria-label',carName(car)+' '+carIdentifier(car))
    button.dataset.index=String(index)
    const img=document.createElement('img')
    img.alt=''
    img.draggable=false
    const name=document.createElement('strong')
    name.textContent=car.short
    name.title=carName(car)
    const identity=document.createElement('span')
    identity.className='car-identity'
    identity.textContent=carIdentifier(car)
    const description=document.createElement('small')
    description.textContent=car.brand
    const selectedMarker=document.createElement('span')
    selectedMarker.className='card-selected'
    button.append(identity,img,name,description,selectedMarker)
    button.addEventListener('click',()=>selectCar(index,true))
    fragment.append(button)
  })
  carList.append(fragment)
  if(typeof IntersectionObserver==='function'){
    thumbnailObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting) continue
        renderThumbnail(Number(entry.target.dataset.index))
        thumbnailObserver.unobserve(entry.target)
      }
    },{root:carList,rootMargin:'0px 95px'})
    for(const card of carList.children) thumbnailObserver.observe(card)
  }else for(const index of visibleCars) renderThumbnail(index)
  selectCar(selected,false)
  if(selected!==0) requestAnimationFrame(()=>revealCard(selected,false))
}

function revealCard(index,smooth){
  const card=carList.children[index]
  const listRect=carList.getBoundingClientRect()
  const cardRect=card.getBoundingClientRect()
  if(cardRect.left>=listRect.left&&cardRect.right<=listRect.right) return
  carList.scrollTo({left:carList.scrollLeft+cardRect.left-listRect.left-(listRect.width-cardRect.width)/2,behavior:smooth&&!motion.matches?'smooth':'auto'})
}

function refreshCarCounter(){
  const current=filteredCars.indexOf(selected)
  const count=filteredCars.length
  $('car-position').textContent=(current<0?'–':String(current+1).padStart(2,'0'))+' / '+count
  $('previous-car').disabled=count===0
  $('next-car').disabled=count===0
  $('garage-count').textContent=count===cars.length?cars.length+' คัน':count+' / '+cars.length+' คัน'
}

function shiftSelectedCar(direction){
  const position=filteredCars.indexOf(selected)
  const count=filteredCars.length
  if(!count) return
  const i=position<0?(direction===1?0:count-1):(position+direction+count)%count
  selectCar(filteredCars[i],true)
}

function filterCarList(){
  const terms=$('car-search').value.trim().toLowerCase().split(/\s+/)
  filteredCars=visibleCars.filter(i=>{
    const car=cars[i]
    const label=[carName(car),car.short,car.year,car.chassis,car.type].join(' ').toLowerCase()
    return terms.every(term=>label.includes(term))
  })
  for(const [i,card] of [...carList.children].entries()) card.hidden=!filteredCars.includes(i)
  $('no-cars').hidden=filteredCars.length!==0
  carList.scrollLeft=0
  refreshCarCounter()
}

function selectCar(index,reveal){
  selected=(index+cars.length)%cars.length
  const car=cars[selected]
  const chosen=selected
  for(const [i,card] of [...carList.children].entries()) card.setAttribute('aria-pressed',String(i===selected))
  refreshCarCounter()
  $('hero-brand').textContent=car.brand
  $('hero-name').textContent=car.name
  $('hero-year').textContent=carIdentifier(car)
  $('hero-spec').textContent=car.type+' · '+drivetrain[car.drive]
  $('hero-art').classList.add('synthetic')
  heroCar.hidden=true
  renderThumbnail(chosen).then(source=>{
    if(chosen!==selected) return
    const image=new Image()
    image.onload=()=>{
      if(chosen!==selected) return
      heroCar.width=image.width
      heroCar.height=image.height
      heroCar.getContext('2d').drawImage(image,0,0)
      heroCar.hidden=false
    }
    image.src=source
  })
  saveChoice('coastline-car',selected)
  if(reveal) revealCard(selected,true)
}

function drawMap(canvas,position,large){
  const ctx=canvas.getContext('2d')
  const {width,height}=canvas
  const pad=large?18:8
  const {minX,maxX,minZ,maxZ}=mapBounds
  const scale=Math.min((width-pad*2)/(maxX-minX),(height-pad*2)/(maxZ-minZ))
  const px=x=>width/2+(x-(minX+maxX)/2)*scale
  const py=z=>height/2-(z-(minZ+maxZ)/2)*scale
  ctx.clearRect(0,0,width,height)
  ctx.fillStyle='#29312a'
  ctx.fillRect(0,0,width,height)
  ctx.strokeStyle='#455246'
  ctx.lineWidth=1
  ctx.beginPath()
  const grid=large?28:16
  for(let y=height%grid/2;y<height;y+=grid){ctx.moveTo(0,y);ctx.lineTo(width,y)}
  for(let x=width%grid/2;x<width;x+=grid){ctx.moveTo(x,0);ctx.lineTo(x,height)}
  ctx.stroke()
  ctx.fillStyle='#44696a'
  ctx.strokeStyle='#6a8b83'
  ctx.beginPath()
  for(let i=0;i<=100;i++){
    const theta=i/100*Math.PI*2
    const x=Math.cos(theta)*158
    const z=Math.sin(theta)*190
    const edge=1.94-lakeFactor(x-16,z+5)
    const a=px(x*edge-16),b=py(z*edge+5)
    if(i===0) ctx.moveTo(a,b)
    else ctx.lineTo(a,b)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.lineCap='round'
  ctx.lineJoin='round'
  for(const path of routes){
    ctx.beginPath()
    path.forEach((point,i)=>i?ctx.lineTo(px(point.x),py(point.z)):ctx.moveTo(px(point.x),py(point.z)))
    ctx.strokeStyle='#17221d'
    ctx.lineWidth=large?8:5
    ctx.stroke()
    ctx.strokeStyle='#a8a58c'
    ctx.lineWidth=large?4:2
    ctx.stroke()
  }
  for(const [i,stop] of destinations.entries()){
    const x=px(stop.point.x),y=py(stop.point.z)
    ctx.beginPath()
    ctx.arc(x,y,large?6:3.2,0,Math.PI*2)
    ctx.fillStyle=spawn===i?'#ffbf65':'#e2d4b4'
    ctx.fill()
    ctx.strokeStyle='#27271e'
    ctx.lineWidth=large?2:1
    ctx.stroke()
    if(large){
      ctx.fillStyle='#fff3d9'
      ctx.strokeStyle='#242b23'
      ctx.lineWidth=4
      ctx.font='bold 14px Tahoma, sans-serif'
      ctx.textAlign=i===1?'left':'right'
      const labelX=x+(i===1?12:-12)
      const labelY=y+(i===0?3:-9)
      ctx.strokeText(stop.name,labelX,labelY)
      ctx.fillText(stop.name,labelX,labelY)
    }
  }

  ctx.fillStyle='#e6ddc4'
  ctx.textAlign='center'
  ctx.font='bold 10px Arial'
  ctx.fillText('N',width-14,18)
  ctx.beginPath()
  ctx.moveTo(width-14,22)
  ctx.lineTo(width-18,30)
  ctx.lineTo(width-10,30)
  ctx.fill()
  if(position){
    ctx.save()
    ctx.translate(px(position.x),py(position.z))
    ctx.rotate(position.yaw)
    ctx.beginPath()
    ctx.moveTo(0,-8)
    ctx.lineTo(5,5)
    ctx.lineTo(0,3)
    ctx.lineTo(-5,5)
    ctx.closePath()
    ctx.fillStyle='#ffbf65'
    ctx.strokeStyle='#1c1b14'
    ctx.lineWidth=1.4
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}

function chooseSpawn(index){
  spawn=index
  saveChoice('coastline-start',spawn)
  $('spawn-label').textContent=destinations[spawn].name
  if(driving){
    drive.travel(destinations[spawn])
    mapDialog.close()
    notify(destinations[spawn].name)
  }else{
    refreshMap()
  }
}

function refreshMap(){
  for(const [i,button] of [...$('map-choices').children].entries()) button.setAttribute('aria-pressed',String(i===spawn))
  drawMap($('route-map'),driving?drive.position():null,true)
}

function releaseControls(){
  if(drive) drive.clear()
  for(const button of document.querySelectorAll('[data-control]')) button.classList.remove('pressed')
}

function openMap(){
  if(mapDialog.open||pauseDialog.open||graphicsDialog.open) return
  $('map-instruction').textContent=driving?'เลือกจุดหมายเพื่อย้ายตำแหน่งรถ':'เลือกจุดเริ่มต้นการขับรถ'
  releaseControls()
  if(driving) drive.pause(true)
  refreshMap()
  mapDialog.showModal()
}

function openPause(){
  if(!driving||mapDialog.open||pauseDialog.open||graphicsDialog.open) return
  releaseControls()
  drive.pause(true)
  pauseDialog.showModal()
}

const hud={gear:$('gear'),speed:$('speed'),fill:$('speed-fill'),distance:$('distance'),location:$('drive-location'),minimap:$('minimap')}
function updateHud(status){
  hud.gear.textContent=status.gear
  hud.speed.textContent=status.kph
  hud.fill.style.width=(status.progress*100)+'%'
  hud.distance.textContent=status.distance.toFixed(2)
  if(hud.location.textContent!==status.location) hud.location.textContent=status.location
  drawMap(hud.minimap,status,false)
}

function returnToGarage(){
  driving=false
  if(drive) drive.stop()
  if(pauseDialog.open) pauseDialog.close()
  if(mapDialog.open) mapDialog.close()
  screen.hidden=true
  menu.hidden=false
  $('game-toast').hidden=true
  startButton.focus({preventScroll:true})
}

function driveError(error){
  console.error(error)
  returnToGarage()
  notify('เปิดฉาก 3D ไม่สำเร็จ ลองเปิดด้วยเบราว์เซอร์ที่รองรับ WebGL 2')
}

async function beginDrive(){
  if(driving||starting) return
  const chosen=selected
  const car=cars[chosen]
  const requestQuality=quality
  starting=true
  startButton.disabled=true
  startButton.textContent='กำลังโหลดรถ…'
  let asset
  try{
    asset=await acquireVehicle(car,{preset:requestQuality})
    if(chosen!==selected||requestQuality!==quality||viewerDialog.open||mapDialog.open||graphicsDialog.open){
      asset.release()
      return
    }
    menu.hidden=true
    screen.hidden=false
    $('menu-message').hidden=true
    if(!drive) drive=createDrive($('viewport'),{onNotice:notify,onUpdate:updateHud,onError:driveError,preset:quality})
    driving=true
    $('drive-car').textContent=car.short+' · '+car.year
    screen.dataset.vehicleSource=asset.source
    drive.start(car,destinations[spawn],asset)
    if(asset.source==='fallback') notify('กำลังใช้โมเดลรถสำรอง')
    $('pause-button').focus({preventScroll:true})
  }catch(error){
    asset?.release()
    driveError(error)
  }finally{
    starting=false
    startButton.disabled=false
    startButton.innerHTML=icon('play')+'เริ่มขับรถ'
  }
}

const keys={KeyW:'gas',ArrowUp:'gas',KeyS:'reverse',ArrowDown:'reverse',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'brake'}
const held=new Set()
window.addEventListener('keydown',event=>{
  if(!driving||mapDialog.open||pauseDialog.open||graphicsDialog.open||event.altKey||event.ctrlKey||event.metaKey) return
  const action=keys[event.code]
  if(action){
    event.preventDefault()
    held.add(event.code)
    drive.control(action,true)
  }else if(!event.repeat){
    if(event.code==='Escape') openPause()
    if(event.code==='KeyR') drive.reset()
    if(event.code==='KeyC') drive.camera()
    if(event.code==='KeyM') openMap()
  }
})
window.addEventListener('keyup',event=>{
  if(!held.delete(event.code)||!drive) return
  const action=keys[event.code]
  if(![...held].some(code=>keys[code]===action)) drive.control(action,false)
})
window.addEventListener('blur',()=>{
  held.clear()
  releaseControls()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&driving) openPause()
})
for(const button of document.querySelectorAll('[data-control]')){
  const {control}=button.dataset
  button.addEventListener('pointerdown',event=>{
    event.preventDefault()
    button.setPointerCapture(event.pointerId)
    button.classList.add('pressed')
    drive?.control(control,true)
  })
  const releasePointer=()=>{
    button.classList.remove('pressed')
    drive?.control(control,false)
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event,releasePointer)
}
for(const dialog of [mapDialog,pauseDialog]){
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close())
  dialog.addEventListener('close',()=>{
    held.clear()
    releaseControls()
    if(driving&&!mapDialog.open&&!pauseDialog.open) drive.pause(false)
  })
}
for(const [index,stop] of destinations.entries()){
  const button=document.createElement('button')
  button.className='secondary'
  button.textContent=stop.name
  button.title=stop.sub
  button.addEventListener('click',()=>chooseSpawn(index))
  $('map-choices').append(button)
}
for(const button of document.querySelectorAll('[data-open-map]')) button.addEventListener('click',openMap)
document.querySelector('[data-fullscreen]').addEventListener('click',async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
    else notify('เบราว์เซอร์นี้ไม่รองรับโหมดเต็มหน้าจอ')
  }catch{notify('เปิดโหมดเต็มหน้าจอไม่ได้')}
})
$('garage-nav').addEventListener('click',()=>$('garage').scrollIntoView({block:'nearest',behavior:motion.matches?'auto':'smooth'}))
$('previous-car').addEventListener('click',()=>shiftSelectedCar(-1))
$('next-car').addEventListener('click',()=>shiftSelectedCar(1))
$('car-search').addEventListener('input',filterCarList)
startButton.addEventListener('click',beginDrive)
$('camera-button').addEventListener('click',()=>drive.camera())
$('reset-button').addEventListener('click',()=>drive.reset())
$('pause-button').addEventListener('click',openPause)
$('resume-drive').addEventListener('click',()=>pauseDialog.close())
$('back-garage').addEventListener('click',returnToGarage)
$('sound-button').addEventListener('click',async event=>{
  const button=event.currentTarget
  try{
    const playing=await drive.toggleSound()
    button.innerHTML=icon(playing?'volume':'mute')
    button.setAttribute('aria-pressed',String(playing))
    button.setAttribute('aria-label',playing?'ปิดเสียง':'เปิดเสียง')
  }catch{notify('เปิดเสียงเครื่องยนต์ไม่ได้')}
})
$('spawn-label').textContent=destinations[spawn].name
prepareCars()


const viewerDialog=$('vehicle-dialog')
const modelHost=$('model-viewport')
let viewer
let modelRequest
const pointers=new Map()

async function openModel(){
  if(viewerDialog.open) return
  const car=cars[selected]
  const request=new AbortController()
  modelRequest=request
  $('model-title').textContent=carName(car)
  $('model-spec').textContent=modelYearLabel(car)+' · '+drivetrain[car.drive]
  const sourceLabel=$('model-source')
  sourceLabel.hidden=true
  const loading=document.createElement('p')
  loading.className='model-status'
  loading.setAttribute('role','status')
  loading.textContent='กำลังโหลดโมเดล 3D…'
  modelHost.replaceChildren(loading)
  viewerDialog.showModal()
  let asset
  const modelCanvas=document.createElement('canvas')
  try{
    asset=await acquireVehicle(car,{preset:quality,signal:request.signal})
    if(request.signal.aborted||!viewerDialog.open){asset.release();return}
    modelCanvas.tabIndex=0
    modelCanvas.setAttribute('aria-label','หมุนโมเดลด้วยปุ่มลูกศร ใช้ปุ่มบวกหรือลบเพื่อซูม')
    modelHost.replaceChildren(modelCanvas)
    modelHost.dataset.vehicleSource=asset.source
    viewer=orbitViewer(modelCanvas,asset,quality)
    if(asset.source==='fallback'){
      sourceLabel.textContent='กำลังแสดงโมเดลสำรอง'
      sourceLabel.hidden=false
    }
    modelCanvas.focus({preventScroll:true})
  }catch(error){
    asset?.release()
    if(request.signal.aborted) return
    viewerDialog.close()
    console.error(error)
    notify('มุมมองโมเดล 3D ต้องใช้เบราว์เซอร์ที่รองรับ WebGL 2')
    return
  }
  modelCanvas.addEventListener('pointerdown',event=>{
    if(event.button!==0&&event.pointerType==='mouse') return
    event.preventDefault()
    modelCanvas.focus({preventScroll:true})
    modelCanvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId,[event.clientX,event.clientY])
    modelCanvas.classList.add('is-dragging')
  })
  modelCanvas.addEventListener('pointermove',event=>{
    if(!pointers.has(event.pointerId)||!viewer) return
    const a=pointers.get(event.pointerId),b=[event.clientX,event.clientY]
    if(pointers.size===2){
      const other=[...pointers].find(([id])=>id!==event.pointerId)[1]
      const before=Math.hypot(a[0]-other[0],a[1]-other[1])
      const after=Math.hypot(b[0]-other[0],b[1]-other[1])
      if(before>3&&after>3) viewer.zoom(before/after)
    }else{
      viewer.orbit(b[0]-a[0],b[1]-a[1])
    }
    pointers.set(event.pointerId,b)
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture']) modelCanvas.addEventListener(type,event=>{
    pointers.delete(event.pointerId)
    if(!pointers.size) modelCanvas.classList.remove('is-dragging')
  })
  modelCanvas.addEventListener('wheel',event=>{
    event.preventDefault()
    viewer?.zoom(Math.exp(Math.max(-150,Math.min(150,event.deltaY))*.002))
  },{passive:false})
  modelCanvas.addEventListener('keydown',event=>{
    const steps={ArrowLeft:[21,0],ArrowRight:[-21,0],ArrowUp:[0,17],ArrowDown:[0,-17]}
    if(steps[event.key]){
      event.preventDefault()
      viewer?.orbit(...steps[event.key])
    }else if(['+','=','-'].includes(event.key)){
      event.preventDefault()
      viewer?.zoom(event.key==='-'?1.14:.88)
    }
  })
}
$('open-model').addEventListener('click',openModel)
viewerDialog.querySelector('[data-close]').addEventListener('click',()=>viewerDialog.close())
viewerDialog.addEventListener('close',()=>{
  modelRequest?.abort()
  viewer?.dispose()
  viewer=undefined
  pointers.clear()
  modelHost.replaceChildren()
})
for(const button of viewerDialog.querySelectorAll('[data-angle]')){
  button.addEventListener('click',()=>viewer?.angle(Number(button.dataset.angle)))
}

for(const button of document.querySelectorAll('[data-open-graphics]')){
  button.addEventListener('click',()=>{
    if(!graphicsDialog.open) graphicsDialog.showModal()
  })
}
graphicsDialog.querySelector('[data-close]').addEventListener('click',()=>graphicsDialog.close())
for(const radio of graphicsDialog.querySelectorAll('input[name="quality"]')){
  radio.checked=radio.value===quality
  radio.addEventListener('change',()=>{
    if(!radio.checked||!qualityKeys.includes(radio.value)) return
    quality=radio.value
    saveChoice('coastline-graphics',quality)
    drive?.setPreset(quality)
  })
}
