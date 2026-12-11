import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {profileFor} from './vehicle-profiles.js'
import {addBody,addCabin,addMesh,geometryBody} from './vehicle-surfaces.js'
import {addFascia,addAccentPanels} from './vehicle-trim.js'

export {cars} from './car-roster.js'

const sided={side:THREE.DoubleSide}
const standard=(color,roughness=.45,metalness=.05,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...sided,...extra})
const tintedGlass=(color,roughness)=>new THREE.MeshPhysicalMaterial({color,roughness,metalness:0,specularIntensity:.54,transparent:true,opacity:.35,depthWrite:false,...sided})
const lamp=(color,emissiveIntensity)=>standard(color,.27,.08,{emissive:color,emissiveIntensity})
const shared = {
  trim:standard(0x23272a,.34,.24), cladding:standard(0x25272a,.70,.15),
  intake:standard(0x101316,.65,.10), slats:standard(0x464b50,.44,.43),
  windowTrim:standard(0x7c8288,.32,.57), glass:tintedGlass(0x182730,.31),
  sideGlass:tintedGlass(0x1b2c35,.29), mirror:standard(0x7f9aaa,.17,.78),
  engineGlass:standard(0x283136,.19,.45), interior:standard(0x252625,.69,.07), upholstery:standard(0x37332f,.78,.02), display:standard(0x273341,.38,.04,{emissive:0x192a3b,emissiveIntensity:.21}),
  headGlass:standard(0x3c474d,.21,.53), tailGlass:standard(0x6a1b20,.25,.32),
  led:lamp(0xe7f4ff,.70), tail:lamp(0xff302e,.62), amber:lamp(0xffab3a,.28),
  rim:standard(0xb0b9c2,.24,.71), chalk:standard(0xf1f1e9,.37,.19),
  badgeBlue:standard(0x1d60a1,.24,.39), yellow:standard(0xf7c745,.38,.16),
  plate:standard(0xc8c6b3,.67,.03), seam:standard(0x262629,.65,.25),
  rubber:standard(0x1c1f21,.91,0), sidewall:standard(0x24272a,.88,0),
  wheelInner:standard(0x303437,.55,.38), brake:standard(0x68686a,.51,.51),
  caliper:standard(0xb81e20,.38,.32), bronze:standard(0x967b51,.36,.73), carbon:standard(0x24272a,.37,.28), redAccent:standard(0xa61820,.43,.41), aeroBlack:standard(0x12181e,.35,.35), blueStripe:standard(0x2f4f75,.32,.37), yellowLed:lamp(0xffdf78,.58), darkRim:standard(0x495059,.33,.72)
}
for(const [role,material] of Object.entries(shared)) material.name=role;
const permanentMaterials=new Set(Object.values(shared))
const halfPi=Math.PI/2

function createShadow(){
  const dimension=64
  const data=new Uint8Array(dimension*dimension*4)
  for(let y=0;y<dimension;y++) for(let x=0;x<dimension;x++){
    const radius=Math.hypot((x+.5)/dimension*2-1,(y+.5)/dimension*2-1)
    data[(y*dimension+x)*4+3]=Math.round(150*(1-THREE.MathUtils.smoothstep(radius,.27,.99)))
  }
  const map=new THREE.DataTexture(data,dimension,dimension)
  map.magFilter=THREE.LinearFilter
  map.minFilter=THREE.LinearFilter
  map.needsUpdate=true
  const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.66})
  permanentMaterials.add(material)
  return material
}
const shadow=createShadow()

function wheelMesh(group,body,mat,wheelPosition,sign) {
  const [x,y,z]=wheelPosition
  const axle=new THREE.Group()
  axle.position.set(x,y,z)
  group.add(axle)
  const rolling=new THREE.Group()
  axle.add(rolling)
  const r=body.radius
  const width=body.tire
  const rimR=r*.70
  const side=width*.5
  const profile=[
    [.66,-.45],[.73,-.51],[.87,-.49],[.955,-.41],[.99,-.28],[1,-.16],
    [1,.16],[.99,.28],[.955,.41],[.87,.49],[.73,.51],[.66,.45]
  ].map(([radius,axial])=>new THREE.Vector2(radius*r,axial*width))
  const tyre=new THREE.LatheGeometry(profile,42).rotateZ(halfPi)
  addMesh(rolling,tyre,mat.rubber)
  for(const tread of [-.243,-.081,.081,.243]){
    const groove=new THREE.TorusGeometry(r*.992,.0023,4,44).rotateY(halfPi)
    addMesh(rolling,groove,mat.wheelInner,[tread*width,0,0])
  }
  const outerX=sign*(side-.013)
  const rimFace=new THREE.TorusGeometry(rimR,.019,7,40).rotateY(halfPi)
  addMesh(rolling,rimFace,mat.rim,[outerX,0,0])
  const inset=new THREE.TorusGeometry(r*.785,.004,4,40).rotateY(halfPi)
  addMesh(rolling,inset,mat.sidewall,[sign*(side+.001),0,0])
  const barrel=new THREE.CylinderGeometry(rimR*.98,rimR*.98,.054,36,1,true).rotateZ(halfPi)
  addMesh(rolling,barrel,mat.wheelInner,[outerX-sign*.030,0,0])
  const disc=new THREE.CylinderGeometry(rimR*.817,rimR*.817,.021,36).rotateZ(halfPi)
  const rotor=new THREE.Group()
  axle.add(rotor)
  addMesh(rotor,disc,mat.brake,[outerX-sign*.043,0,0])
  for(let n=0;n<14;n++){
    const a=n*Math.PI/7
    const hole=new THREE.CircleGeometry(.009,8).rotateY(sign*halfPi)
    addMesh(rotor,hole,mat.wheelInner,[outerX-sign*.031,Math.cos(a)*rimR*.68,Math.sin(a)*rimR*.68])
  }
  combineMeshes(rotor)
  const brake=new THREE.CapsuleGeometry(.028,.089,5,9)
  const caliper=addMesh(axle,brake,mat.caliper,[outerX-sign*.038,r*.42,r*.29])
  caliper.rotation.x=-.92
  const spokeCount=body.profile.spokes
  const shape=new THREE.Shape()
  const base=spokeCount>6?.021:.031
  shape.moveTo(-base,.045)
  shape.lineTo(base,.040)
  shape.lineTo(base*.79,rimR*.95)
  shape.lineTo(-base*.64,rimR*1.023)
  shape.lineTo(-base*.94,rimR*.80)
  shape.closePath()
  for(let i=0;i<spokeCount;i++){
    const a=i*2*Math.PI/spokeCount
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,steps:1}).rotateY(sign*halfPi)
    const spoke=addMesh(rolling,geometry,mat.rim,[outerX,0,0])
    spoke.rotation.x=a
  }
  const hub=new THREE.CylinderGeometry(r*.17,r*.19,.024,20).rotateZ(halfPi)
  addMesh(rolling,hub,mat.rim,[outerX,0,0])
  const cap=new THREE.CylinderGeometry(r*.085,r*.10,.010,16).rotateZ(halfPi)
  addMesh(rolling,cap,mat.wheelInner,[outerX+sign*.014,0,0])
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5
    const nut=new THREE.CylinderGeometry(.009,.009,.008,6).rotateZ(halfPi)
    addMesh(rolling,nut,mat.rim,[outerX+sign*.013,Math.cos(angle)*r*.128,Math.sin(angle)*r*.128])
  }
  return {axle,rolling}
}

function combineMeshes(group){
  const batches=new Map()
  group.traverse(object=>{
    if(!object.isMesh) return
    object.updateMatrix()
    const geometry=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone()
    geometry.applyMatrix4(object.matrix)
    for(const name of Object.keys(geometry.attributes)){
      if(name!=='position'&&name!=='normal') geometry.deleteAttribute(name)
    }
    if(!batches.has(object.material)) batches.set(object.material,[])
    batches.get(object.material).push(geometry)
    object.geometry.dispose()
  })
  group.clear()
  for(const [material,geometries] of batches){
    addMesh(group,mergeGeometries(geometries),material)
    for(const geometry of geometries) geometry.dispose()
  }
}

export function addVehicleShadow(vehicle,{width,length}) {
  const geometry=new THREE.PlaneGeometry(width*1.84,length*1.18).rotateX(-halfPi)
  return addMesh(vehicle,geometry,shadow,[0,.015,0])
}

export function makeCar(car, withShadow=true) {
  const profile=profileFor(car)
  const body=geometryBody(profile)
  const vehicle=new THREE.Group()
  const model=new THREE.Group()
  vehicle.add(model)
  const paint=new THREE.MeshPhysicalMaterial({
    name:'VehiclePaint',color:car.color,roughness:.235,metalness:.54,clearcoat:1,clearcoatRoughness:.123,
    envMapIntensity:1.09,side:THREE.DoubleSide
  })
  const roof=car.style==='i8'||car.trim==='m3cs'?shared.carbon:paint
  const rim=car.trim==='m5cs'?shared.bronze:['nismo','darkHorse','spiritR','m3cs'].includes(car.trim)?shared.darkRim:shared.rim
  const led=['m3cs','m5cs'].includes(car.trim)?shared.yellowLed:shared.led
  const materials={...shared,paint,roof,rim,led}
  addBody(model,body,paint,materials.intake)
  addCabin(model,body,materials)
  addFascia(model,body,materials,car)
  addAccentPanels(model,body,materials,car)
  combineMeshes(model)
  if(withShadow) addVehicleShadow(vehicle,body)
  const wheels=[],swivel=[]
  for(const sign of [-1,1]) for(const z of [body.frontAxle,body.rearAxle]){
    const t=.5-z/body.length
    const x=sign*(body.widthAt(t)-body.tire*.53)
    const {axle,rolling}=wheelMesh(vehicle,body,materials,[x,body.radius,z],sign)
    combineMeshes(rolling)
    wheels.push(rolling)
    if(z===body.frontAxle) swivel.push(axle)
  }
  vehicle.userData={wheels,swivel,width:body.width,length:body.length}
  return vehicle
}

export function disposeCar(car) {
  const materials=new Set()
  car.traverse(object=>{
    if(!object.isMesh) return
    object.geometry.dispose()
    if(!permanentMaterials.has(object.material)) materials.add(object.material)
  })
  for(const material of materials) material.dispose()
}
