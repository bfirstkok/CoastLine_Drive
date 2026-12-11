import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Box3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {cars} from '../src/car-roster.js'
import {acquireVehicle,normalizeVehicle} from '../src/vehicle-assets.js'
import {profileFor} from '../src/vehicle-profiles.js'
import {wheelCorners} from '../src/vehicle-layout.js'

const assetRoot=new URL('../dist/assets/vehicles/',import.meta.url)
const requests=new Map()
const missing=new Set()
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.document={baseURI:'http://coastline.test/'}
globalThis.location=new URL(document.baseURI)
globalThis.fetch=async input=>{
  const url=new URL(input)
  const name=url.pathname.split('/').at(-1)
  requests.set(name,(requests.get(name)||0)+1)
  if(missing.has(name)) return new Response(null,{status:404})
  return new Response(await readFile(new URL(name,assetRoot)),{headers:{'content-type':'model/gltf-binary'}})
}

function validateRig(handle,car){
  const model=handle.model
  assert.equal(model.userData.wheels.length,4)
  assert.equal(model.userData.swivel.length,2)
  const bounds=new Box3().setFromObject(model,true)
  assert.ok(Math.abs(bounds.min.y)<.018,'tires rest on Y=0')
  const [,,wheelbase,,,clearance]=profileFor(car).dimensions
  const shell=new Box3().setFromObject(model.children[0],true)
  let preserveClearance=false
  model.children[0].traverse(node=>{if(node.userData?.preserve_clearance) preserveClearance=true})
  if(preserveClearance) assert.ok(shell.min.y>.04&&shell.min.y<.35,'preserved physical clearance')
  else assert.ok(Math.abs(shell.min.y-clearance)<.003,'chassis clearance')
  const pivots=wheelCorners.map(corner=>model.getObjectByName('CoastlineAxle_'+corner))
  const actualWheelbase=(pivots[0].position.z+pivots[1].position.z-pivots[2].position.z-pivots[3].position.z)/2
  assert.ok(Math.abs(actualWheelbase-wheelbase)<.004,'wheelbase in meters')
  assert.ok(pivots[0].position.x>pivots[1].position.x,'positive X is driver left')
  model.userData.swivel[0].rotation.y=.2
  model.userData.wheels[0].rotation.x=.3
  assert.ok(Math.abs(model.userData.swivel[1].rotation.y)<1e-6)
  assert.ok(Math.abs(model.userData.wheels[1].rotation.x)<1e-6)
  assert.ok(pivots.every(pivot=>pivot.isGroup))
}

assert.equal(cars.length,23)
const reference=cars[0]
const [first,second]=await Promise.all([
  acquireVehicle(reference,{preset:'high',withShadow:false}),acquireVehicle(reference,{preset:'high',withShadow:false})
])
assert.equal(first.source,'glb')
assert.ok(first.path.endsWith('m3-g80-high.glb'))
assert.equal(requests.get('m3-g80-high.glb'),1,'concurrent downloads coalesce')
validateRig(first,reference)
assert.ok(Math.abs(second.model.userData.wheels[0].rotation.x)<1e-6,'clones have independent transforms')
assert.ok(Math.abs(second.model.userData.swivel[0].rotation.y)<1e-6,'clones have independent steering')
first.release()
second.release()
const lowM3=await acquireVehicle(reference,{preset:'low',withShadow:false})
assert.equal(lowM3.source,'glb')
assert.ok(lowM3.path.endsWith('m3-g80-low.glb'))
validateRig(lowM3,reference)
lowM3.release()

for(const car of cars){
  const asset=await acquireVehicle(car,{preset:'medium',withShadow:false})
  assert.equal(asset.source,'glb',car.name+' package load: '+asset.reason)
  validateRig(asset,car)
  asset.release()
}
missing.add('pista.glb')
for(const car of cars.slice(0,10)){
  const asset=await acquireVehicle(car)
  asset.release()
}
const backup=await acquireVehicle(cars.at(-1))
assert.equal(backup.source,'fallback')
assert.equal(backup.model.userData.swivel.length,2)
assert.equal(backup.model.userData.wheels.length,4)
backup.release()
assert.equal(requests.get('pista.glb'),2,'requested packaged asset then a single missing request')
const again=await acquireVehicle(cars.at(-1))
assert.equal(again.source,'fallback')
assert.equal(requests.get('pista.glb'),2,'missing asset uses negative cache')
again.release()
const abort=new AbortController()
abort.abort()
await assert.rejects(acquireVehicle(reference,{signal:abort.signal}),{name:'AbortError'})
const data=await readFile(new URL('m3-g80-medium.glb',assetRoot))
const raw=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
raw.scene.rotation.y=Math.PI
raw.scene.scale.setScalar(100)
const normalized=normalizeVehicle(raw.scene,reference,{yaw:180})
assert.ok(Math.abs(normalized.getObjectByName('CoastlineAxle_FL').position.z-
  normalized.getObjectByName('CoastlineAxle_RL').position.z-profileFor(reference).dimensions[2])<.004,
  'centimeter asset with reversed forward direction normalizes')
console.log('Verified 25 GLBs (23 cars including BMW M3 G80 High/Medium/Low), wheel rigs and dimensions, cache, cancellation, and 404 fallback.')

