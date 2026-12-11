import {mkdir, mkdtemp, readFile, rename, readdir, rmdir, stat, unlink, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {BufferAttribute, MathUtils} from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {cars} from '../src/car-roster.js'
import {makeCar,disposeCar} from '../src/cars.js'
import {assetKey, wheelCorners} from '../src/vehicle-layout.js'

// GLTFExporter uses FileReader for binary GLB chunks even with no images.
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer()
    this.onloadend?.()
  }
}

const target=resolve('dist/assets/vehicles')
const temporary=await mkdtemp(join(tmpdir(),'coastline-glb-'))
const packer=resolve('node_modules/gltfpack/cli.js')
const requested=process.argv.slice(2)
const selected=requested.length?cars.filter(car=>requested.includes(assetKey(car))):cars
if(!selected.length||requested.some(key=>!selected.some(car=>assetKey(car)===key))){
  throw new Error('Pass existing asset keys, or omit them to export the whole garage.')
}
await mkdir(target,{recursive:true})

function addDetailUV(mesh){
  const {position,normal}=mesh.geometry.attributes
  if(!position||!normal) return
  const uv=new Float32Array(position.count*2)
  for(let i=0;i<position.count;i++){
    const axes=[Math.abs(normal.getX(i)),Math.abs(normal.getY(i)),Math.abs(normal.getZ(i))]
    const dominant=axes.indexOf(Math.max(...axes))
    uv[2*i]=dominant===0?position.getZ(i):position.getX(i)
    uv[2*i+1]=dominant===1?position.getZ(i):position.getY(i)
  }
  mesh.geometry.setAttribute('uv',new BufferAttribute(uv,2))
}

try {
  for(const car of selected){
    const key=assetKey(car)
    const model=makeCar(car,false)
    const wheels=model.userData.wheels
    const axleOrder=['FR','RR','FL','RL']
    for(const [i,rolling] of wheels.entries()){
      const corner=axleOrder[i]
      if(!wheelCorners.includes(corner)) throw new Error('Unknown wheel position')
      rolling.name='Wheel_'+corner
      rolling.parent.name='Axle_'+corner
    }
    model.name='Vehicle'
    model.children[0].name='Body'
    model.userData={provenance:'Coastline Drive original model',vehicle:key,front:'+Z',units:'meters'}
    model.traverse(node=>{if(node.isMesh) addDetailUV(node)})
    const raw=join(temporary,key+'.glb')
    try{
      const bytes=await new GLTFExporter().parseAsync(model,{binary:true})
      await writeFile(raw,new Uint8Array(bytes))
      for(const preset of key==='m3'?['standard','high']:['standard']){
        const detail=preset==='high'
        const name=key+(detail?'-high':'')+'.glb'
        const result=join(temporary,'packed-'+name)
        const flags=['-i',raw,'-o',result,'-cc','-ce','ext','-kn','-km','-ke','-kv','-vp','15','-vn','10',
          '-si',detail?'0.94':'0.60','-se',detail?'0.001':'0.004','-slb']
        execFileSync(process.execPath,[packer,...flags],{stdio:['ignore','ignore','pipe']})
        try{await rename(result,join(target,name))}
        catch(error){
          if(error.code!=='EXDEV') throw error
          await writeFile(join(target,name),await readFile(result))
        }
        const size=(await stat(join(target,name))).size
        console.log(name+' '+Math.round(size/1024)+' KiB')
      }
    }finally{disposeCar(model)}
  }
}finally{
  for(const name of await readdir(temporary)) await unlink(join(temporary,name))
  await rmdir(temporary)
}

