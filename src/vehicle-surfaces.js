import * as THREE from 'three'
import {bodyStations} from './vehicle-profiles.js'

const {clamp,lerp,smoothstep}=THREE.MathUtils
const UP=new THREE.Vector3(0,1,0)

// A monotone cubic spline rounds each body station without overshooting a crease.
function interpolate(points, values, t, straight=false) {
  if(t<=points[0]) return values[0]
  if(t>=points.at(-1)) return values.at(-1)
  let i=0
  while(points[i+1]<t) i++
  const delta=(j)=>(values[j+1]-values[j])/(points[j+1]-points[j])
  const m=(a,b)=>a*b>0?2*a*b/(a+b):0
  const distance=points[i+1]-points[i]
  const a=values[i], b=values[i+1]
  const u=(t-points[i])/distance
  if(straight) return lerp(a,b,u)
  const da=(i===0?delta(i):m(delta(i-1),delta(i)))*distance
  const db=(i===points.length-2?delta(i):m(delta(i),delta(i+1)))*distance
  return (2*u**3-3*u**2+1)*a+(u**3-2*u**2+u)*da+(-2*u**3+3*u**2)*b+(u**3-u**2)*db
}

export function geometryBody(profile) {
  const [width,length,wheelbase,radius,tire,clearance,axleBias]=profile.dimensions
  const frontAxle=wheelbase/2+axleBias
  const rearAxle=-wheelbase/2+axleBias
  const wheelOpen=radius+.065
  const widthAt=t=>width*.5*interpolate(bodyStations,profile.widths,t,profile.straight)
  const deckAt=t=>interpolate(bodyStations,profile.deck,t,profile.straight)
  function zAt(t,u=0){
    const bend=profile.wrap[0]*(1-smoothstep(t,0,.19))-profile.wrap[1]*smoothstep(t,.82,1)
    return (.5-t)*length-bend*u*u
  }
  const bumperInset=(t,height)=>(1-smoothstep(height,.04,.54))*(.075*(1-smoothstep(t,0,.08))-.09*smoothstep(t,.92,1))
  function wheelArch(t) {
    const z=zAt(t,.96)
    const gap=Math.min(Math.abs(z-frontAxle),Math.abs(z-rearAxle))
    const wheel=wheelOpen
    if(gap>=wheel) return clearance
    const arc=Math.sqrt(1-(gap/wheel)**2)
    return clearance+(radius+wheel-clearance)*arc
  }
  function section(t) {
    const deck=deckAt(t)
    const width=widthAt(t)
    const arch=wheelArch(t)
    const shoulder=deck-(.105+.047*profile.crease)
    const rimY=Math.min(arch,shoulder-.008)
    const rocker=lerp(.935,.985,clamp((arch-clearance)/.5,0,1))
    const shoulderWidth=lerp(.946,.982,profile.crease)
    const skin=[
      [0,deck+.026],[.28,deck+.022],[.55,deck+.010],[.76,deck-.018],
      [.902,deck-.053],[shoulderWidth,deck-.094],[1,shoulder],
      [1.003,lerp(rimY,shoulder,.69)],[.981,lerp(rimY,shoulder,.34)],[rocker,rimY]
    ]
    return skin.map(([u,y],i)=>{
      if(profile.sculpt){
        const bonnet=smoothstep(t,.037,.16)*(1-smoothstep(t,.23,.33))
        const rail=Math.exp(-((u-.55)**2)/.016)
        const bulge=Math.exp(-((u-.18)**2)/.10)
        if(i<6) y+=bonnet*(.019*rail+.018*bulge)
        const skirt=smoothstep(t,.23,.34)*(1-smoothstep(t,.65,.766))
        if(i===7) u-=skirt*.019
        if(i===8) u-=skirt*.042
      }
      return [u*width,y,zAt(t,u)-bumperInset(t,(y-clearance)/(deck-clearance))]
    })
  }
  function hood(t,u,offset=0){
    const cuts=section(t)
    const edge=cuts[6][0]
    const x=Math.abs(u)*edge
    let k=0
    while(k<5&&cuts[k+1][0]<x) k++
    const a=cuts[k], b=cuts[k+1]
    const f=clamp((x-a[0])/(b[0]-a[0]),0,1)
    return [x*Math.sign(u),lerp(a[1],b[1],f)+offset,lerp(a[2],b[2],f)]
  }
  function flank(side,t,height,offset=0) {
    const cuts=section(t)
    const lower=cuts[9][1]
    const upper=cuts[4][1]
    const y=lerp(lower,upper,clamp(height,0,1))
    let k=4
    while(k<8&&cuts[k+1][1]>y) k++
    const a=cuts[k],b=cuts[k+1]
    const f=clamp((a[1]-y)/Math.max(.0001,a[1]-b[1]),0,1)
    return [side*(lerp(a[0],b[0],f)+offset),y,lerp(a[2],b[2],f)]
  }
  function fascia(front,x,y,offset=0){
    const t=front?0:1
    const edge=section(t)
    const sill=edge.at(-1)
    const shoulder=edge[6]
    const amount=Math.abs(x)
    const top=hood(t,x)
    const sideY=lerp(sill[1],shoulder[1],y)
    let i=6
    while(i<8&&edge[i+1][1]>sideY) i++
    const a=edge[i],b=edge[i+1]
    const step=clamp((a[1]-sideY)/Math.max(.0001,a[1]-b[1]),0,1)
    const sideX=lerp(a[0],b[0],step)
    const sideZ=lerp(a[2],b[2],step)
    const v=lerp(sill[1],top[1],y)
    const centerZ=zAt(t,0)-bumperInset(t,(v-clearance)/(deckAt(t)-clearance))
    const topCurveError=top[2]-(zAt(t,0)+(shoulder[2]-zAt(t,0))*amount**2)
    const z=lerp(centerZ,sideZ,amount**2)+topCurveError*y**4
    return [x*sideX,v,z+(front?offset:-offset)]
  }
  return {profile,width,length,wheelbase,radius,tire,clearance,frontAxle,rearAxle,wheelOpen,widthAt,deckAt,zAt,section,hood,flank,fascia}
}

function grid(positions,rows,columns) {
  const indices=[]
  for(let r=0;r<rows-1;r++) for(let c=0;c<columns-1;c++){
    const a=r*columns+c
    const b=a+1
    const d=a+columns
    indices.push(a,b,d,b,d+1,d)
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function addMesh(group,geometry,material,position) {
  const mesh=new THREE.Mesh(geometry,material)
  if(position) mesh.position.fromArray(position)
  group.add(mesh)
  return mesh
}

function addBackedSurface(group, geometry, material) {
  geometry.computeBoundingSphere()
  return addMesh(group,geometry,material)
}

export function addBody(group,body,paint,black) {
  const resolution=168
  const outer=[],innerSides=[[],[]]
  for(let i=0;i<=resolution;i++){
    const section=body.section(i/resolution)
    for(let j=section.length-1;j>0;j--){
      const [x,y,z]=section[j]; outer.push(-x,y,z)
    }
    for(const point of section) outer.push(...point)
    const [x,y,z]=section.at(-1)
    for(const [j,side] of [-1,1].entries()){
      innerSides[j].push(side*x,y,z,side*(x-.084),y-.021,z)
    }
  }
  addBackedSurface(group,grid(outer,resolution+1,19),paint)
  for(const strip of innerSides) addMesh(group,grid(strip,resolution+1,2),black)
  for(const turn of [body.frontAxle,body.rearAxle]){
    const t=.5-turn/body.length
    const inset=body.widthAt(t)-body.tire*.96
    for(const sign of [-1,1]){
      const well=[]
      for(let i=0;i<=24;i++){
        const angle=Math.PI*i/24
        const y=body.radius+Math.sin(angle)*(body.radius+.062)
        const z=turn+Math.cos(angle)*(body.radius+.062)
        well.push(sign*inset,y,z,sign*inset,body.clearance-.012,z)
      }
      addMesh(group,grid(well,25,2),black)
    }
  }
  for(const front of [true,false]){
    const cap=[]
    const columns=35
    const t=front?0:1
    const shoulder=body.section(t)[6][0]
    // Keep the seams of the end cap on the same longitudinal knots as the body skin.
    const sidePoints=body.section(t).slice(0,7).map(([x])=>x/shoulder)
    const knots=[...sidePoints.slice(1).reverse().map(x=>-x),...sidePoints]
    const samples=[]
    for(let i=0;i<knots.length-1;i++) for(let j=0;j<5;j++) samples.push(lerp(knots[i],knots[i+1],j/5))
    samples.push(1)
    for(const x of samples) for(let j=0;j<columns;j++) cap.push(...body.fascia(front,x,j/(columns-1)))
    addMesh(group,grid(cap,samples.length,columns),paint)
  }
}

export function polygon(group, points, project, material, subdivisions=5, holes=[]) {
  const outline=points.map(point=>new THREE.Vector2(...point))
  const openings=holes.map(hole=>hole.map(point=>new THREE.Vector2(...point)))
  const faces=THREE.ShapeUtils.triangulateShape(outline,openings)
  const flat=outline.concat(...openings)
  const positions=[],indices=[]
  for(const [ai,bi,ci] of faces){
    const a=flat[ai],b=flat[bi],c=flat[ci]
    const start=positions.length/3
    const rows=[]
    for(let row=0;row<=subdivisions;row++){
      rows.push(positions.length/3)
      const u=row/subdivisions
      for(let col=0;col<=subdivisions-row;col++){
        const v=col/subdivisions
        positions.push(...project(a.x+(b.x-a.x)*u+(c.x-a.x)*v,a.y+(b.y-a.y)*u+(c.y-a.y)*v))
      }
    }
    if(positions.length/3===start) continue
    for(let row=0;row<subdivisions;row++) for(let col=0;col<subdivisions-row;col++){
      const aIndex=rows[row]+col
      const bIndex=rows[row+1]+col
      indices.push(aIndex,bIndex,aIndex+1)
      if(col<subdivisions-row-1) indices.push(aIndex+1,bIndex,bIndex+1)
    }
  }
  if(!indices.length) return
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return addMesh(group,geometry,material)
}

export function stroke(group, points, project, material, radius, closed=false) {
  const vertices=[]
  const edges=closed?points.length:points.length-1
  for(let i=0;i<edges;i++){
    const a=points[i],b=points[(i+1)%points.length]
    const count=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*18))
    for(let j=0;j<count;j++) vertices.push(new THREE.Vector3(...project(lerp(a[0],b[0],j/count),lerp(a[1],b[1],j/count))))
  }
  if(!closed) vertices.push(new THREE.Vector3(...project(...points.at(-1))))
  const curve=new THREE.CatmullRomCurve3(vertices,closed,'centripetal')
  return addMesh(group,new THREE.TubeGeometry(curve,Math.min(90,Math.max(10,vertices.length*2)),radius,5,closed),material)
}

export function link(group,start,end,width,depth,material) {
  const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end)
  const piece=addMesh(group,new THREE.BoxGeometry(width,a.distanceTo(b),depth),material,a.clone().add(b).multiplyScalar(.5).toArray())
  piece.quaternion.setFromUnitVectors(UP,b.sub(a).normalize())
  return piece
}

export function addSideBand(group,body,material,sign,start,end,lo,hi){
  const positions=[]
  const indices=[]
  let last=null
  for(let i=0;i<=140;i++){
    const t=lerp(start,end,i/140)
    const section=body.section(t)
    const low=section.at(-1)[1],high=section[4][1]
    const bottom=Math.max(low,lo)
    const top=Math.min(high,hi)
    if(bottom>=top){last=null;continue}
    const pos=positions.length/3
    positions.push(...body.flank(sign,t,(bottom-low)/(high-low),.009),...body.flank(sign,t,(top-low)/(high-low),.009))
    if(last!==null) indices.push(last,last+1,pos,last+1,pos+1,pos)
    last=pos
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  addMesh(group,geometry,material)
}

export function addCabin(group,body,materials) {
  const roof=body.profile.roof
  const times=roof.map(([t])=>t)
  const heights=roof.map(([,y])=>y)
  const widths=roof.map(([, ,u])=>u)
  const start=times[0], end=times.at(-1)
  const straight=body.profile.straight
  const roofY=t=>interpolate(times,heights,t,straight)
  const roofWidth=t=>body.widthAt(t)*interpolate(times,widths,t,straight)
  const span=end-start
  const top=(t,u,offset=0)=>{
    const width=roofWidth(t)
    return [u*width,roofY(t)+(.019*(1-u*u))+offset,body.zAt(t,u*.70)]
  }
  const side=(sign,t,v,offset=0)=>{
    const deck=body.deckAt(t)
    const y=lerp(deck-.028,roofY(t),v)
    const x=lerp(body.widthAt(t)*.828,roofWidth(t),v)+.013*Math.sin(v*Math.PI)
    return [sign*(x+offset),y,body.zAt(t,.65)]
  }
  if(body.profile.open){
    const windscreen=[]
    for(let i=0;i<=23;i++) for(let j=0;j<=12;j++) windscreen.push(...top(lerp(start,end,i/23),j/6-1))
    addMesh(group,grid(windscreen,24,13),materials.glass)
    const cockpit=[[.506,-.72],[.506,.72],[.63,.75],[.735,.61],[.74,-.61],[.63,-.75]]
    const deck=(t,u)=>body.hood(t,u,.008)
    polygon(group,cockpit,deck,materials.interior,9)
    stroke(group,cockpit,deck,materials.trim,.026,true)
    const steering=new THREE.TorusGeometry(.149,.018,7,20)
    const wheel=addMesh(group,steering,materials.trim,body.hood(.541,.32,.16))
    wheel.rotation.x=.45
    for(const s of [-1,1]){
      stroke(group,[[start,s],[end,s]],top,materials.paint,.026)
      const [x, ,z]=body.hood(.644,s*.41,.04)
      const seat=addMesh(group,new THREE.CapsuleGeometry(.142,.19,5,10),materials.interior,[x,.985,z])
      seat.rotation.x=-.20
      const roll=addMesh(group,new THREE.TorusGeometry(.146,.019,6,14,Math.PI),materials.rim,[x,.958,z-.16])
      roll.rotation.y=Math.PI
    }
    stroke(group,[[end,-1],[end,1]],top,materials.trim,.028)
    stroke(group,[[start,-1],[start,1]],top,materials.trim,.017)
    return
  }
  const windEnd=times[straight?1:2]
  const roofEnd=times[straight?3:4]
  const sheets=[[start,windEnd,materials.glass],[windEnd,roofEnd,materials.roof],[roofEnd,end,materials.glass]]
  for(const [a,b,material] of sheets){
    const positions=[]
    for(let i=0;i<=25;i++) for(let j=0;j<=16;j++) positions.push(...top(lerp(a,b,i/25),j/8-1))
    addMesh(group,grid(positions,26,17),material)
  }
  for(const sign of [-1,1]){
    const project=(t,v,offset=0)=>side(sign,t,v,offset)
    const t=u=>start+u*span
    const mid=body.profile.doors===4?.55:.65
    const main=[[t(.085),.135],[t(.235),.91],[t(mid-.034),.95],[t(mid-.017),.11]]
    const rear=[[t(mid+.014),.11],[t(mid+.014),.95],[t(.72),.93],[t(.91),.55],[t(.939),.15]]
    const sideFrame=[[start,0],[end,0],[end,1],[start,1]]
    polygon(group,sideFrame,project,materials.paint,13,[main,rear])
    for(const outline of [main,rear]){
      polygon(group,outline,(a,b)=>project(a,b,.003),materials.sideGlass,12)
      stroke(group,outline,(a,b)=>project(a,b,.014),materials.trim,.011,true)
    }
    stroke(group,[[t(.07),.108],[t(.47),.105],[t(.74),.105],[t(.947),.146]],(a,b)=>project(a,b,.014),materials.windowTrim,.012)
    stroke(group,[[start,sign],[windEnd,sign],[roofEnd,sign],[end,sign]],(t,u)=>top(t,u,.005),materials.trim,.010)
  }
  stroke(group,[[windEnd,-1],[windEnd,1]],(a,b)=>top(a,b,.004),materials.trim,.009)
  stroke(group,[[roofEnd,-1],[roofEnd,1]],(a,b)=>top(a,b,.004),materials.trim,.009)
  addInterior(group,body,materials,start,end)
  if(body.profile.rails){
    for(const side of [-1,1]){
      const startRail=times[2]+.026
      const endRail=times[4]-.011
      stroke(group,[[startRail,side*.79],[startRail+.031,side*.76],[endRail-.03,side*.76],[endRail,side*.78]],(t,u)=>top(t,u,.049),materials.windowTrim,.023)
      for(const t of [startRail+.015,endRail-.016]) link(group,top(t,side*.77),top(t,side*.77,.056),.034,.037,materials.trim)
    }
  }
}


function addInterior(group,body,materials,start,end){
  const {profile,width,length}=body
  const seatBase=profile.dimensions[5]+(profile.cladding && !profile.straight?.54:.37)
  const box=(x,y,z,w,h,d,mat)=>{
    const mesh=addMesh(group,new THREE.BoxGeometry(w,h,d),mat,[x,y,z])
    return mesh
  }
  const oval=(x,y,z,w,h,d,mat)=>{
    const mesh=addMesh(group,new THREE.SphereGeometry(1,18,10),mat,[x,y,z])
    mesh.scale.set(w,h,d)
    return mesh
  }
  const seats=t=>{
    for(const sign of [-1,1]){
      const x=sign*width*.204
      const z=body.zAt(t)
      const cushionY=seatBase
      oval(x,cushionY,z,.205,.095,.245,materials.upholstery)
      const back=oval(x,cushionY+.232,z-.168,.198,.279,.108,materials.upholstery)
      back.rotation.x=-.205
      oval(x,cushionY+.47,z-.224,.109,.124,.080,materials.upholstery)
      for(const side of [-1,1]){
        oval(x+side*.156,cushionY+.213,z-.096,.052,.198,.063,materials.interior)
      }
    }
  }
  const span=end-start
  const cabinFloor=[[start+.014,-.71],[start+.014,.71],[end-.026,.64],[end-.026,-.64]]
  polygon(group,cabinFloor,(t,u)=>body.hood(t,u,.006),materials.interior,17)
  seats(start+span*.44)
  if(profile.doors===4||profile.straight){
    const z=body.zAt(start+span*.749)
    oval(0,seatBase+.072,z,width*.358,.105,.252,materials.upholstery)
    const back=oval(0,seatBase+.283,z-.184,width*.36,.23,.095,materials.upholstery)
    back.rotation.x=-.18
    for(const s of [-1,1]) oval(width*.218*s,seatBase+.441,z-.237,.093,.094,.063,materials.upholstery)
  }
  const dashT=start+.041
  const dashZ=body.zAt(dashT)
  const dashY=body.deckAt(dashT)-.045
  oval(0,dashY,dashZ,width*.394,.10,.21,materials.interior)
  box(0,dashY+.052,dashZ-.153,.20,.087,.028,materials.display)
  box(0,seatBase+.014,dashZ-.45,.136,.17,.71,materials.trim)
  box(0,seatBase+.127,dashZ-.40,.033,.07,.062,materials.rim)
  const driver=profile.straight?.225:-.225
  const steering=addMesh(group,new THREE.TorusGeometry(.154,.024,8,28),materials.interior,[driver,dashY+.082,dashZ-.205])
  steering.rotation.x=.40
  box(driver,dashY+.08,dashZ-.216,.172,.057,.044,materials.interior)
  oval(driver,dashY+.081,dashZ-.242,.068,.060,.029,materials.trim)
  box(0,profile.dimensions[5]+.14,0,width*.69,.058,length*.68,materials.interior)
}
