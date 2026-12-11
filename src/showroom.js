import * as THREE from 'three'
import {acquireVehicle} from './vehicle-assets.js'
import {ambientEnvironment,configureShadow,createFramePipeline,graphics,setReflections} from './render-quality.js'

function createStudio(canvas=null){
  const renderer=new THREE.WebGLRenderer({canvas:canvas||undefined,alpha:!canvas,antialias:true,preserveDrawingBuffer:!canvas})
  renderer.setClearColor(0,canvas?1:0)
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.05
  const scene=new THREE.Scene()
  scene.environment=ambientEnvironment()
  scene.environmentIntensity=.76
  scene.add(new THREE.HemisphereLight(0xe6edf6,0x62626b,1.02))
  const key=new THREE.DirectionalLight(0xffedda,2.35)
  key.position.set(-4.5,6.8,4.6)
  scene.add(key,key.target)
  const rim=new THREE.DirectionalLight(0xbdcfff,1.48)
  rim.position.set(3.6,3.3,-5.9)
  scene.add(rim)
  const softBox=new THREE.DirectionalLight(0xedf0ff,.38)
  softBox.position.set(4,2.0,5.4)
  scene.add(softBox)
  let floor
  if(canvas){
    scene.background=new THREE.Color(0x22252a)
    scene.fog=new THREE.Fog(0x22252a,6,19)
    floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshStandardMaterial({
      color:0x25292e,roughness:.99,metalness:0,envMap:ambientEnvironment(),envMapIntensity:.13
    }))
    floor.rotation.x=-Math.PI/2
    floor.position.y=-.012
    floor.receiveShadow=true
    scene.add(floor)
  }
  return {renderer,scene,key,dispose(){
    key.shadow.dispose()
    floor?.material.dispose()
    floor?.geometry.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }}
}

export function vehiclePreview(){
  const view=createStudio()
  const {renderer,scene}=view
  renderer.setSize(560,316)
  const camera=new THREE.PerspectiveCamera(32,560/316,.1,55)
  const controller=new AbortController()
  let pending=Promise.resolve()
  let key
  return {
    draw(car,canvas,preset){
      const task=pending.then(async()=>{
        controller.signal.throwIfAborted()
        if(key!==preset){
          key=preset
          await setReflections(scene,'studio',preset,()=>!controller.signal.aborted)
        }
        const asset=await acquireVehicle(car,{preset:preset==='low'?'low':'medium',signal:controller.signal})
        try{
          const {model}=asset
          const length=model.userData.length
          camera.position.set(-length*.78,length*.41,length*1.00)
          camera.lookAt(0,.58,0)
          scene.add(model)
          renderer.render(scene,camera)
          canvas.width=560
          canvas.height=316
          canvas.getContext('2d').drawImage(renderer.domElement,0,0)
        }finally{asset.release()}
      })
      pending=task.catch(()=>{})
      return task
    },
    dispose(){controller.abort();view.dispose()}
  }
}

export function orbitViewer(canvas,asset,preset){
  const view=createStudio(canvas)
  const {renderer,scene,key}=view
  const camera=new THREE.PerspectiveCamera(33,1,.10,70)
  const pipeline=createFramePipeline(renderer,scene,camera,'studio')
  let azimuth=-.84,elevation=.245,closed=false
  const model=asset.model
  const length=model.userData.length
  const original=length*1.26
  let distance=original
  scene.add(model)
  configureShadow(key,graphics[preset].shadow,5)
  pipeline.setPreset(preset)

  function draw(){
    if(closed) return
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height) return
    pipeline.resize(width,height)
    const fit=Math.max(1,1.60/camera.aspect)
    const radius=distance*fit
    const aim=.51
    camera.position.set(Math.sin(azimuth)*Math.cos(elevation)*radius,aim+Math.sin(elevation)*radius,Math.cos(azimuth)*Math.cos(elevation)*radius)
    camera.lookAt(0,aim,0)
    pipeline.render()
  }

  const observer=new ResizeObserver(draw)
  observer.observe(canvas)
  draw()
  setReflections(scene,'studio',preset,()=>!closed,draw)
  return {
    orbit(x,y){azimuth-=x*.008;elevation=THREE.MathUtils.clamp(elevation+y*.008,.009,1.24);draw()},
    zoom(multiple){distance=THREE.MathUtils.clamp(distance*multiple,original*.64,original*1.83);draw()},
    angle(value,newElevation=.245){azimuth=value;elevation=newElevation;distance=original;draw()},
    dispose(){
      if(closed) return
      closed=true
      observer.disconnect()
      asset.release()
      pipeline.dispose()
      view.dispose()
    }
  }
}

