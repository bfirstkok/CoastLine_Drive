import * as THREE from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'

export const graphics={
  low:{dpr:1,resolution:.86,shadow:0,hdr:false,ao:false,bloom:false},
  medium:{dpr:1.2,resolution:1,shadow:1024,hdr:true,ao:false,bloom:false},
  high:{dpr:1.65,resolution:1,shadow:2048,hdr:true,ao:true,bloom:true}
}
const hdrCache=new Map()
let ambient
export function ambientEnvironment(){
  if(ambient) return ambient
  const w=128,h=64,pixels=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const horizon=Math.exp(-((y/h-.49)**2)*26)
    const sky=1-THREE.MathUtils.smoothstep(y/h,.38,.72)
    const sun=Math.max(0,Math.cos(x/w*Math.PI*2-2.10))**12*horizon
    const i=(y*w+x)*4
    pixels[i]=57+sky*67+horizon*62+sun*67
    pixels[i+1]=60+sky*84+horizon*50+sun*39
    pixels[i+2]=54+sky*109+horizon*34
    pixels[i+3]=255
  }
  ambient=new THREE.DataTexture(pixels,w,h)
  ambient.mapping=THREE.EquirectangularReflectionMapping
  ambient.colorSpace=THREE.SRGBColorSpace
  ambient.minFilter=ambient.magFilter=THREE.LinearFilter
  ambient.needsUpdate=true
  return ambient
}

export function environmentFor(kind){
  if(typeof location==='undefined'||!['http:','https:'].includes(location.protocol)) return Promise.resolve(null)
  if(!hdrCache.has(kind)){
    const path='./assets/lighting/'+(kind==='road'?'sunset':'studio')+'.hdr'
    const task=new HDRLoader().loadAsync(path).then(texture=>{
      texture.mapping=THREE.EquirectangularReflectionMapping
      return texture
    },()=>{
      hdrCache.delete(kind)
      return null
    })
    hdrCache.set(kind,task)
  }
  return hdrCache.get(kind)
}

export function setReflections(scene,kind,preset,valid=()=>true,onReady=()=>{}){
  const apply=texture=>{
    scene.environment=texture||ambientEnvironment()
    scene.environmentIntensity=texture?(kind==='road'?.49:.52):.64
    scene.environmentRotation.y=kind==='road'?.92:-.24
  }
  apply()
  if(graphics[preset].hdr){
    return environmentFor(kind).then(texture=>{
      if(valid()&&texture){apply(texture);onReady()}
    })
  }
  return Promise.resolve()
}

export function configureShadow(light,size,range){
  light.castShadow=size>0
  if(!size) return
  const shadow=light.shadow
  if(shadow.map&&shadow.mapSize.x!==size){
    shadow.map.dispose()
    shadow.map=null
  }
  shadow.mapSize.set(size,size)
  const camera=shadow.camera
  camera.left=-range
  camera.right=range
  camera.top=range
  camera.bottom=-range
  camera.near=.7
  camera.far=range*5+25
  camera.updateProjectionMatrix()
  shadow.normalBias=.016
  shadow.bias=-.00013
  shadow.radius=2.4
  shadow.needsUpdate=true
}

export function createFramePipeline(renderer,scene,camera,kind){
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=kind==='road'?1.0:1.08
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.shadowMap.type=THREE.PCFShadowMap
  let preset='medium',composer,ao,bloom,output,renderPass
  let width=0,height=0
  const clip=new THREE.Box3()
  function releaseEffects(){
    ao?.dispose()
    bloom?.dispose()
    output?.dispose()
    renderPass?.dispose()
    composer?.dispose()
    ao=bloom=output=renderPass=composer=undefined
  }
  function resize(nextWidth,nextHeight){
    if(!nextWidth||!nextHeight) return
    if(nextWidth===width&&nextHeight===height) return
    width=nextWidth
    height=nextHeight
    resizeTargets()
  }
  function resizeTargets(){
    if(!width||!height) return
    const settings=graphics[preset]
    const ratio=Math.min((globalThis.devicePixelRatio||1)*settings.resolution,settings.dpr)
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    if(composer){
      composer.setPixelRatio(ratio)
      composer.setSize(width,height)
      ao?.setSize(Math.max(32,Math.ceil(width*ratio*.5)),Math.max(32,Math.ceil(height*ratio*.5)))
    }
  }
  function setPreset(key){
    preset=key
    const settings=graphics[key]
    renderer.shadowMap.enabled=!!settings.shadow
    releaseEffects()
    if((settings.ao||settings.bloom)&&renderer.extensions.has('EXT_color_buffer_float')){
      const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true})
      // Use MSAA only in the small studio view. The game caps internal resolution on high-DPI displays.
      target.samples=kind==='road'?0:Math.min(4,renderer.capabilities.maxSamples)
      composer=new EffectComposer(renderer,target)
      renderPass=new RenderPass(scene,camera)
      composer.addPass(renderPass)
      if(settings.ao){
        ao=new GTAOPass(scene,camera,1,1,undefined,{
          radius:kind==='road'?.72:.52,
          thickness:.29,distanceFallOff:1.0,samples:10,screenSpaceRadius:false
        },{samples:9,radius:3})
        ao.blendIntensity=kind==='road'?.48:.62
        composer.addPass(ao)
      }
      if(settings.bloom){
        bloom=new UnrealBloomPass(new THREE.Vector2(1,1),kind==='road'?.11:.14,.22,2.08)
        composer.addPass(bloom)
      }
      output=new OutputPass()
      composer.addPass(output)
    }
    resizeTargets()
  }
  return {
    setPreset,resize,
    render(anchor){
      if(ao&&anchor){
        clip.min.set(anchor.x-11,anchor.y-3,anchor.z-13)
        clip.max.set(anchor.x+11,anchor.y+5,anchor.z+13)
        ao.setSceneClipBox(clip)
      }
      if(composer) composer.render()
      else renderer.render(scene,camera)
    },
    dispose:releaseEffects
  }
}

