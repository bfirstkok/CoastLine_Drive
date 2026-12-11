import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makeCar,disposeCar,addVehicleShadow} from './cars.js'
import {profileFor} from './vehicle-profiles.js'
import {assetKey,wheelCorners,wheelNodeNames} from './vehicle-layout.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const entries = new Map()
const maxEntries = 6
const byteBudget = 192 * 1024 * 1024
const failedRetry = 120000
const sharedDetail = new Set()
const center = new THREE.Vector3()

function makeDetailTextures() {
  const size=64
  const normals=new Uint8Array(size*size*4)
  const pixels=new Uint8Array(size*size*4)
  let rng=137
  const noise=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296)-.5
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=(y*size+x)*4
    const strand=((x>>3)+(y>>3))%2===0
    const grain=8*Math.sin((strand?y:x)*Math.PI/4)
    normals[i]=128+(strand?grain:noise()*3)
    normals[i+1]=128+(strand?noise()*3:grain)
    normals[i+2]=255
    normals[i+3]=255
    const variation=198+(strand?22:-12)+grain*.45
    pixels[i]=pixels[i+1]=pixels[i+2]=variation
    pixels[i+3]=255
  }
  function texture(bytes,sRGB=false){
    const tex=new THREE.DataTexture(bytes,size,size)
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping
    tex.magFilter=THREE.LinearFilter
    tex.minFilter=THREE.LinearMipmapLinearFilter
    tex.generateMipmaps=true
    tex.colorSpace=sRGB?THREE.SRGBColorSpace:THREE.NoColorSpace
    tex.repeat.set(3,3)
    tex.anisotropy=4
    tex.needsUpdate=true
    sharedDetail.add(tex)
    return tex
  }
  return {normal:texture(normals),weave:texture(pixels,true)}
}
let detailing

export function applyVehicleMaterials(root) {
  detailing??=makeDetailTextures()
  const seen=new Set()
  root.traverse(node=>{
    if(!node.isMesh) return
    if(node.isSkinnedMesh) throw new Error('A drivable vehicle must use rigid wheel nodes.')
    node.castShadow=true
    node.receiveShadow=true
    const items=Array.isArray(node.material)?node.material:[node.material]
    for(const material of items){
      if(!material||seen.has(material)) continue
      seen.add(material)
      const name=material.name
      if(name==='VehiclePaint'&&material.isMeshPhysicalMaterial){
        material.clearcoat=1
        material.clearcoatRoughness=.115
        material.roughness=.205
        material.metalness=.55
        material.envMapIntensity=1.13
        if(node.geometry.hasAttribute('uv')){
          material.clearcoatNormalMap=detailing.normal
          material.clearcoatNormalScale.set(.17,.17)
        }
      }
      if(name==='glass'||name==='sideGlass'){
        material.roughness=.135
        material.opacity=name==='glass'?.60:.61
        material.depthWrite=false
        material.transparent=true
        node.castShadow=false
      }
      if(name==='slats'){
        material.color.setHex(0x222529)
        material.metalness=.09
        material.roughness=.65
      }
      if(name==='intake'){
        material.color.setHex(0x101214)
        material.metalness=0
        material.roughness=.75
      }
      if(['rubber','sidewall'].includes(name)){
        material.roughness=name==='rubber'?.91:.74
        material.metalness=0
      }
      if(['rim','windowTrim','mirror','bronze','darkRim'].includes(name)){
        material.roughness=name==='mirror'?.12:.26
        material.metalness=.83
      }
      if(['carbon','aeroBlack'].includes(name)&&node.geometry.hasAttribute('uv')){
        material.map=detailing.weave
        material.normalMap=detailing.normal
        material.normalScale.set(.22,.22)
        material.roughness=.31
      }
      if(['led','yellowLed','tail','amber'].includes(name)){
        material.emissiveIntensity=name==='tail'?1.25:2.35
      }
      for(const tex of Object.values(material)){
        if(tex?.isTexture&&!sharedDetail.has(tex)) tex.anisotropy=Math.max(tex.anisotropy||1,4)
      }
      material.needsUpdate=true
    }
    if(items.every(material=>material?.transparent||material?.transmission>0)) node.castShadow=false
  })
}

export function normalizeVehicle(source,car,{yaw=0}={}) {
  const [width,length,wheelbase,referenceRadius,,clearance,axleBias]=profileFor(car).dimensions
  const model=new THREE.Group()
  const shell=new THREE.Group()
  shell.rotation.y=THREE.MathUtils.degToRad(yaw)
  shell.add(source)
  model.add(shell)
  model.updateMatrixWorld(true)
  const wheels=wheelCorners.map(corner=>{
    const {axle,roll}=wheelNodeNames(corner)
    const rolling=source.getObjectByName(roll)
    const carrier=source.getObjectByName(axle)
    if(!rolling) throw new Error('Missing wheel node '+roll)
    if(carrier&&rolling.parent!==carrier) throw new Error('Wheel must be a direct child of '+axle)
    return {corner,roll,axle,rolling,carrier,center:rolling.getWorldPosition(new THREE.Vector3())}
  })
  const frontZ=(wheels[0].center.z+wheels[1].center.z)/2
  const rearZ=(wheels[2].center.z+wheels[3].center.z)/2
  const leftX=(wheels[0].center.x+wheels[2].center.x)/2
  const rightX=(wheels[1].center.x+wheels[3].center.x)/2
  const originalWheelbase=frontZ-rearZ
  if(!Number.isFinite(originalWheelbase)||originalWheelbase<.01||leftX-rightX<.01){
    throw new Error('Vehicle axes must map to +Z forward, +Y up and +X left.')
  }
  const scale=wheelbase/originalWheelbase
  shell.scale.setScalar(scale)
  shell.position.set(-(leftX+rightX)*.5*scale,0,axleBias-(frontZ+rearZ)*.5*scale)
  model.updateMatrixWorld(true)

  const placement=wheels.map(wheel=>{
    const bounds=new THREE.Box3().setFromObject(wheel.rolling,true)
    const measuredRadius=(bounds.max.y-bounds.min.y)*.5
    if(bounds.isEmpty()||!Number.isFinite(measuredRadius)||measuredRadius<referenceRadius*.55||measuredRadius>referenceRadius*1.65){
      throw new Error('Invalid tire dimensions at '+wheel.corner)
    }
    return {wheel,bounds,measuredRadius}
  })
  const pivots=[]
  const radii=[]
  let groundShift=0
  for(const {wheel,bounds,measuredRadius} of placement){
    const at=wheel.rolling.getWorldPosition(center)
    const steer=new THREE.Group()
    steer.name='CoastlineAxle_'+wheel.corner
    steer.position.copy(at)
    model.add(steer)
    const spin=new THREE.Group()
    spin.name='CoastlineWheel_'+wheel.corner
    steer.add(spin)
    spin.attach(wheel.rolling)
    if(wheel.carrier) steer.attach(wheel.carrier)
    steer.position.y-=bounds.min.y
    groundShift+=bounds.min.y
    pivots.push(steer.name)
    radii.push(measuredRadius)
  }
  shell.updateMatrixWorld(true)
  const chassisBounds=new THREE.Box3().setFromObject(shell,true)
  if(chassisBounds.isEmpty()||!Number.isFinite(chassisBounds.min.y)) throw new Error('Vehicle body is empty.')
  let preserveClearance=!!source.userData?.preserve_clearance
  if(!preserveClearance) source.traverse(node=>{if(node.userData?.preserve_clearance) preserveClearance=true})
  if(preserveClearance) shell.position.y-=groundShift/placement.length
  else shell.position.y+=clearance-chassisBounds.min.y
  model.updateMatrixWorld(true)
  model.userData={pivots,radii,length,width}
  return model
}

function resources(root) {
  const materials=new Set(), geometries=new Set(), textures=new Set()
  root.traverse(node=>{
    if(!node.isMesh) return
    geometries.add(node.geometry)
    for(const material of [node.material].flat()){
      if(!material) continue
      materials.add(material)
      for(const texture of Object.values(material)){
        if(texture?.isTexture&&!sharedDetail.has(texture)) textures.add(texture)
      }
    }
  })
  return {materials,geometries,textures}
}

function freeResources(root){
  const {materials,geometries,textures}=resources(root)
  for(const material of materials) material.dispose()
  for(const geometry of geometries) geometry.dispose()
  for(const texture of textures){
    texture.dispose()
    texture.image?.close?.()
  }
}

function residentBytes(root) {
  const buffers=new Set()
  let bytes=0
  const {geometries,textures}=resources(root)
  for(const geometry of geometries){
    for(const attribute of [...Object.values(geometry.attributes),geometry.index]){
      if(attribute?.array) buffers.add(attribute.array.buffer)
    }
  }
  for(const buffer of buffers) bytes+=buffer.byteLength
  for(const texture of textures){
    if(texture.image?.width) bytes+=texture.image.width*texture.image.height*4*1.34
  }
  return bytes
}

function trimCache() {
  let resident=0
  for(const entry of entries.values()) resident+=entry.bytes||0
  const idle=[...entries.values()].filter(entry=>entry.model&&entry.users===0)
    .sort((a,b)=>a.used-b.used)
  for(const entry of idle){
    if(entries.size<=maxEntries&&resident<=byteBudget) break
    entries.delete(entry.key)
    resident-=entry.bytes
    freeResources(entry.model)
  }
  // Limit failed entries as well. Unexpired misses prevent repeated requests while scrolling.
  if(entries.size>maxEntries+8){
    for(const entry of entries.values()){
      if(entry.error&&entry.users===0) entries.delete(entry.key)
      if(entries.size<=maxEntries+8) break
    }
  }
}

async function fetchTemplate(path,car,yaw) {
  const url=new URL(path,document.baseURI)
  const response=await fetch(url,{signal:AbortSignal.timeout(10000)})
  if(!response.ok) throw new Error('Vehicle HTTP '+response.status)
  const bytes=await response.arrayBuffer()
  if(bytes.byteLength<20||bytes.byteLength>32*1024*1024) throw new Error('Vehicle file size outside limits.')
  const gltf=await loader.parseAsync(bytes,new URL('.',url).href)
  try {
    applyVehicleMaterials(gltf.scene)
    return normalizeVehicle(gltf.scene,car,{yaw})
  } catch(error){
    freeResources(gltf.scene)
    throw error
  }
}

function requestTemplate(path,car,yaw){
  const key=assetKey(car)+'|'+path+'|'+yaw
  let entry=entries.get(key)
  if(entry?.error&&Date.now()-entry.used>failedRetry){
    entries.delete(key)
    entry=undefined
  }
  if(!entry){
    entry={key,users:0,used:Date.now(),bytes:0}
    entry.promise=fetchTemplate(path,car,yaw).then(model=>{
      entry.model=model
      entry.bytes=residentBytes(model)
      return model
    }, error=>{
      entry.error=error
      return null
    })
    entries.set(key,entry)
  }
  entry.users++
  entry.used=Date.now()
  return entry
}

function releaseTemplate(entry){
  entry.users--
  entry.used=Date.now()
  trimCache()
}

export async function acquireVehicle(car,{preset='medium',withShadow=true,signal}={}){
  const key=assetKey(car)
  const folder='./assets/vehicles/'
  const source=car.asset
  const file=source?.file||key+'.glb'
  const high=source?.high||(!source&&key==='m3'?'m3-high.glb':null)
  const lod=preset==='high'?high:preset==='low'?source?.low:null
  const paths=lod&&lod!==file?[folder+lod,folder+file]:[folder+file]
  const yaw=source?.yaw||0
  let reason='Direct file mode uses the offline model.'
  if(typeof document!=='undefined'&&['http:','https:'].includes(location.protocol)){
    for(const path of paths){
      signal?.throwIfAborted()
      const entry=requestTemplate(path,car,yaw)
      const template=await entry.promise
      if(!template||signal?.aborted){
        reason=entry.error?.message||reason
        releaseTemplate(entry)
        signal?.throwIfAborted()
        continue
      }
      const model=template.clone(true)
      const {pivots}=model.userData
      model.userData.swivel=pivots.slice(0,2).map(id=>model.getObjectByName(id))
      model.userData.wheels=wheelCorners.map(id=>model.getObjectByName('CoastlineWheel_'+id))
      const shadow=withShadow?addVehicleShadow(model,model.userData):null
      let released=false
      return {model,source:'glb',path,release(){
        if(released) return
        released=true
        model.removeFromParent()
        shadow?.geometry.dispose()
        releaseTemplate(entry)
      }}
    }
  }
  signal?.throwIfAborted()
  const model=makeCar(car,withShadow)
  model.userData.radii=model.userData.wheels.map(()=>profileFor(car).dimensions[3])
  model.traverse(node=>{
    if(node.isMesh&&!node.material.transparent){node.castShadow=true;node.receiveShadow=true}
  })
  let released=false
  return {model,source:'fallback',reason,release(){
    if(released) return
    released=true
    model.removeFromParent()
    disposeCar(model)
  }}
}

