import * as THREE from 'three'
import {makeCar,disposeCar,drivingReflections} from './cars.js'
import {ground,closestRoad,roadHalf,areaName,buildWorld} from './world.js'

const {clamp,damp,lerp}=THREE.MathUtils
const views=[
  {name:'กล้องตามท้ายรถ',distance:8.8,height:3.8,lookAhead:7.8,fov:63},
  {name:'กล้องมุมกว้าง',distance:14.0,height:7.5,lookAhead:7.6,fov:68},
  {name:'กล้องฝากระโปรง',distance:-1.34,height:1.24,lookAhead:48,fov:71}
]

function engineAudio(){
  let context,oscillator,detail,gain,filter
  return {
    async enable(){
      if(!context){
        const Audio=window.AudioContext||window.webkitAudioContext
        if(!Audio) return false
        context=new Audio()
        oscillator=context.createOscillator()
        detail=context.createOscillator()
        filter=context.createBiquadFilter()
        gain=context.createGain()
        oscillator.type='triangle'
        detail.type='sawtooth'
        filter.type='lowpass'
        filter.frequency.value=155
        oscillator.connect(filter)
        detail.connect(filter)
        filter.connect(gain)
        gain.connect(context.destination)
        gain.gain.value=0
        oscillator.start()
        detail.start()
      }
      await context.resume()
      return true
    },
    update(speed,throttle,audible){
      if(!context) return
      const time=context.currentTime
      const rpm=35+Math.abs(speed)*1.55+(Math.abs(speed)>1&&throttle?7:0)
      oscillator.frequency.setTargetAtTime(rpm,time,.08)
      detail.frequency.setTargetAtTime(rpm*1.98,time,.08)
      filter.frequency.setTargetAtTime(120+Math.abs(speed)*4,time,.12)
      gain.gain.setTargetAtTime(audible?(throttle?.039:.023):0,time,.09)
    }
  }
}

export function createDrive(host,{onUpdate,onNotice,onError}){
  const renderer=new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6))
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  const canvas=renderer.domElement
  canvas.setAttribute('aria-hidden','true')
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    pause(true)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    if(active) pause(false)
  })
  const scene=new THREE.Scene()
  scene.environment=drivingReflections()
  scene.environmentIntensity=.58
  const camera=new THREE.PerspectiveCamera(views[0].fov,1,.09,2700)
  const {waterTime,obstacles}=buildWorld(scene)
  const engine=engineAudio()
  host.replaceChildren(canvas)
  const controls=new Set()
  const player={x:0,z:0,y:0,yaw:0,speed:0,distance:0,steer:0}
  const desired=new THREE.Vector3()
  const lookAt=new THREE.Vector3()
  const orientation=new THREE.Euler(0,0,0,'YXZ')
  let car,model,nearest,lastTime,frame,hudTime=0,active=false,paused=false,sound=false,soundRequest=0,view=0,snap=true

  function resize(){
    const width=host.clientWidth
    const height=host.clientHeight
    if(!width||!height) return
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize',resize)

  function syncModel(dt){
    const dx=Math.sin(player.yaw)
    const dz=Math.cos(player.yaw)
    const y=ground(player.x,player.z)+.24
    player.y=snap?y:damp(player.y,y,12,dt)
    model.position.set(player.x,player.y,player.z)
    const front=ground(player.x+dx*1.8,player.z+dz*1.8)
    const back=ground(player.x-dx*1.8,player.z-dz*1.8)
    const pitch=clamp(Math.atan2(front-back,3.6),-.33,.33)
    orientation.set(-pitch,player.yaw,-player.steer*clamp(Math.abs(player.speed)/24,0,.8)*.075)
    model.quaternion.setFromEuler(orientation)
    for(const wheel of model.userData.wheels) wheel.rotation.x-=player.speed*dt*3
    for(const axle of model.userData.swivel) axle.rotation.y=player.steer*.32

    const mode=views[view]
    model.visible=view!==2
    const cx=player.x-dx*mode.distance,cz=player.z-dz*mode.distance
    desired.set(cx,Math.max(player.y+mode.height,ground(cx,cz)+mode.height*.73),cz)
    if(snap||view===2) camera.position.copy(desired)
    else camera.position.lerp(desired,1-Math.exp(-dt*7))
    const targetY=player.y+(view===2?.45:1.22)+pitch*mode.lookAhead*.50
    if(snap||view===2) lookAt.set(player.x+dx*mode.lookAhead,targetY,player.z+dz*mode.lookAhead)
    else {
      lookAt.x=damp(lookAt.x,player.x+dx*mode.lookAhead,8,dt)
      lookAt.y=damp(lookAt.y,targetY,8,dt)
      lookAt.z=damp(lookAt.z,player.z+dz*mode.lookAhead,8,dt)
    }
    camera.lookAt(lookAt)
    snap=false
  }

  function reposition(point,announce){
    player.x=point.x+point.dz*2.35
    player.z=point.z-point.dx*2.35
    player.yaw=Math.atan2(point.dx,point.dz)
    player.speed=0
    player.steer=0
    nearest=closestRoad(player.x,player.z)
    snap=true
    if(announce) onNotice(announce)
    draw(0,true)
  }

  function update(dt){
    const forward=controls.has('gas')
    const backward=controls.has('reverse')
    const handbrake=controls.has('brake')
    const throttle=Number(forward)-Number(backward)
    const steer=Number(controls.has('left'))-Number(controls.has('right'))
    const velocity=Math.abs(player.speed)
    const onRoad=nearest.distance<roadHalf+1.2
    const max=onRoad?car.speed/3.6:18
    if(handbrake){
      player.speed=Math.sign(player.speed)*Math.max(0,velocity-dt*(onRoad?19:14))
    }else if(throttle){
      const braking=throttle*player.speed<-.1
      const acceleration=braking?13:car.power*(onRoad?1:.57)*(throttle===-1?.49:1)
      const resistance=braking?1:Math.max(.22,1-velocity/(max*1.3))
      player.speed+=throttle*acceleration*resistance*dt
      if(!onRoad && player.speed>max) player.speed=Math.max(max,player.speed-dt*8)
      if(!braking && onRoad) player.speed=Math.min(max,player.speed)
      player.speed=Math.max(-9,player.speed)
    }else{
      player.speed=Math.sign(player.speed)*Math.max(0,velocity-dt*(onRoad?1.17:2.8))
    }
    player.steer=damp(player.steer,steer,9,dt)
    const motion=clamp(Math.abs(player.speed)/3,0,1)
    const agility=(1.53-Math.min(velocity/102,.64))*car.grip
    player.yaw+=player.steer*Math.sign(player.speed)*motion*agility*dt*(handbrake?1.13:1)
    const x=player.x+Math.sin(player.yaw)*player.speed*dt
    const z=player.z+Math.cos(player.yaw)*player.speed*dt
    if(Math.abs(x)>577||Math.abs(z)>577||ground(x,z)<.05){
      reposition(nearest.point,'กลับมาที่ถนนแล้ว')
      return
    }
    const collision=obstacles.some(box=>Math.abs(x-box.x)<box.w+.69&&Math.abs(z-box.z)<box.d+.69)
    if(collision){
      player.speed=0
    }else{
      player.x=x
      player.z=z
      nearest=closestRoad(x,z)
      player.distance+=Math.abs(player.speed)*dt/1000
    }
  }

  function draw(dt,forceHud=false){
    if(!model) return
    syncModel(dt)
    renderer.render(scene,camera)
    hudTime+=dt
    if(forceHud||hudTime>=.066){
      hudTime=0
      const kph=Math.round(Math.abs(player.speed)*3.6)
      onUpdate({
        kph,gear:kph===0?'N':player.speed<0?'R':String(Math.min(6,Math.floor(kph/36)+1)),
        distance:player.distance,progress:Math.min(1,kph/car.speed),
        x:player.x,z:player.z,yaw:player.yaw,location:areaName(player.x,player.z)
      })
    }
  }

  function tick(time){
    frame=undefined
    if(!active||paused) return
    const dt=lastTime?Math.min((time-lastTime)/1000,.035):1/60
    lastTime=time
    update(dt)
    waterTime.value+=dt
    draw(dt)
    engine.update(player.speed,controls.has('gas')||controls.has('reverse'),sound)
    frame=requestAnimationFrame(nextFrame)
  }

  function nextFrame(time){
    try{tick(time)}
    catch(error){
      stop()
      onError(error)
    }
  }

  function pause(value){
    paused=value
    controls.clear()
    lastTime=0
    if(frame!==undefined) cancelAnimationFrame(frame)
    frame=undefined
    if(active&&!paused) frame=requestAnimationFrame(nextFrame)
    else engine.update(0,false,false)
  }

  function stop(){
    active=false
    pause(true)
  }

  return {
    start(spec,destination){
      if(model){scene.remove(model);disposeCar(model)}
      car=spec
      model=makeCar(car)
      scene.add(model)
      player.distance=0
      active=true
      view=0
      camera.fov=views[0].fov
      resize()
      reposition(destination.point)
      pause(false)
    },
    stop,
    pause,
    reset(){if(active) reposition(nearest.point,'กลับมาที่ถนนแล้ว')},
    travel(destination){if(active) reposition(destination.point)},
    camera(){
      view=(view+1)%views.length
      camera.fov=views[view].fov
      camera.updateProjectionMatrix()
      snap=true
      if(paused) draw(0,true)
      onNotice(views[view].name)
    },
    control(action,pressed){
      if(pressed&&active&&!paused) controls.add(action)
      else controls.delete(action)
    },
    clear(){controls.clear()},
    async toggleSound(){
      const request=++soundRequest
      if(sound){sound=false;engine.update(0,false,false);return false}
      const enabled=await engine.enable()
      if(request===soundRequest) sound=enabled
      return sound
    },
    position(){return {...player}}
  }
}

