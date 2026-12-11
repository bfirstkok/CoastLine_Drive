import * as THREE from 'three'

const vector = ([x,z])=>new THREE.Vector3(x,0,z)
const loopPoints = [
  [12,-247],[105,-243],[186,-215],[244,-154],[283,-62],[280,42],[245,118],[215,195],
  [132,260],[18,275],[-90,258],[-173,226],[-236,172],[-253,90],[-244,22],[-278,-39],
  [-264,-109],[-219,-175],[-144,-225],[-71,-245]
]
const cityPoints = [[-144,-225],[-154,-272],[-129,-307],[-69,-311],[30,-311],[110,-309],[166,-287],[186,-215]]
const hillPoints = [[-236,172],[-294,189],[-340,234],[-338,278],[-293,322],[-208,350],[-111,338],[-44,304],[18,275]]
export const mapBounds={minX:-376,maxX:324,minZ:-334,maxZ:371}
export const roadHalf=5.7
const waterLevel=.15
const size=1380
const terrainSteps=138
const spacing=size/terrainSteps
const terrainStart=-size/2
const heightValues=new Float32Array((terrainSteps+1)**2)

export function lakeFactor(x,z){
  const normalizedX=(x+16)/158
  const normalizedZ=(z-5)/190
  const theta=Math.atan2(normalizedZ,normalizedX)
  return Math.hypot(normalizedX,normalizedZ)+Math.sin(theta*3+.65)*.068+Math.cos(theta*5)*.035
}
const mound=(x,z,cx,cz,spread,height)=>height*Math.exp(-((x-cx)**2+(z-cz)**2)/(spread**2))
function rawHeight(x,z){
  const lake=lakeFactor(x,z)
  const dry=THREE.MathUtils.smoothstep(lake,.91,1.10)
  const hills=mound(x,z,-389,275,150,45)+mound(x,z,-160,450,163,57)
    +mound(x,z,301,335,156,25)+mound(x,z,386,-27,132,15)+mound(x,z,-414,-85,146,12)
  const outer=THREE.MathUtils.smoothstep(Math.hypot(x*.83,z),255,478)
  const wave=(Math.cos(x/27+z/59)*1.6+Math.sin(z/38-x/65)*1.9)*outer
  return -5.2+dry*(7.65+hills+wave)
}
for(let z=0;z<=terrainSteps;z++) for(let x=0;x<=terrainSteps;x++){
  heightValues[z*(terrainSteps+1)+x]=rawHeight(terrainStart+x*spacing,terrainStart+z*spacing)
}
export function ground(x,z){
  const gx=THREE.MathUtils.clamp((x-terrainStart)/spacing,0,terrainSteps-.001)
  const gz=THREE.MathUtils.clamp((z-terrainStart)/spacing,0,terrainSteps-.001)
  const i=Math.floor(gx)
  const j=Math.floor(gz)
  const u=gx-i
  const v=gz-j
  const a=heightValues[j*(terrainSteps+1)+i]
  const b=heightValues[j*(terrainSteps+1)+i+1]
  const c=heightValues[(j+1)*(terrainSteps+1)+i]
  const d=heightValues[(j+1)*(terrainSteps+1)+i+1]
  if(u+v<=1) return a+(b-a)*u+(c-a)*v
  return d+(c-d)*(1-u)+(b-d)*(1-v)
}

function makeRoute(points,closed){
  const curve=new THREE.CatmullRomCurve3(points.map(vector),closed,'centripetal')
  curve.arcLengthDivisions=1000
  const count=Math.ceil(curve.getLength()/2.2)
  const samples=curve.getSpacedPoints(count)
  return samples.map((point,i)=>{
    const prev=samples[i-1]||samples[closed?count-1:0]
    const next=samples[i+1]||samples[closed?1:count]
    const direction=next.clone().sub(prev).normalize()
    return {x:point.x,z:point.z,dx:direction.x,dz:direction.z}
  })
}
export const routes=[makeRoute(loopPoints,true),makeRoute(cityPoints,false),makeRoute(hillPoints,false)]
const routeSamples=routes.flat()
export function closestRoad(x,z){
  let result=routeSamples[0]
  let distance=Infinity
  for(const point of routeSamples){
    const gap=(point.x-x)**2+(point.z-z)**2
    if(gap<distance){distance=gap;result=point}
  }
  return {point:result,distance:Math.sqrt(distance)}
}
export const destinations=[
  {name:'เมืองริมทะเลสาบ',sub:'ย่านร้านค้าและท่าเรือ',point:closestRoad(-103,-310).point},
  {name:'ถนนเลียบทะเลสาบ',sub:'โค้งเลียบฝั่งตะวันออก',point:closestRoad(280,-46).point},
  {name:'จุดชมวิวบนเขา',sub:'ถนนคดเคี้ยวเหนือทะเลสาบ',point:closestRoad(-282,328).point}
]
export function areaName(x,z){
  if(z < -204) return destinations[0].name
  if(z > 225 || (z > 125 && x < -258)) return destinations[2].name
  return destinations[1].name
}

function randomGenerator(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}
const color=(value)=>new THREE.Color(value)
const standard=(value,extra={})=>new THREE.MeshStandardMaterial({color:value,roughness:1,...extra})
const dummy=new THREE.Object3D()

function instance(scene,geometry,material,items){
  if(!items.length) return
  const mesh=new THREE.InstancedMesh(geometry,material,items.length)
  items.forEach(([x,y,z,sx,sy,sz,rotation,shade],i)=>{
    dummy.position.set(x,y,z)
    dummy.scale.set(sx,sy,sz)
    dummy.rotation.set(0,rotation||0,0)
    dummy.updateMatrix()
    mesh.setMatrixAt(i,dummy.matrix)
    if(shade) mesh.setColorAt(i,shade)
  })
  scene.add(mesh)
}

function terrain(scene){
  const geo=new THREE.PlaneGeometry(size,size,terrainSteps,terrainSteps).rotateX(-Math.PI/2)
  const p=geo.attributes.position
  const colors=[]
  const random=randomGenerator(57)
  const grassA=color(0x818a51)
  const grassB=color(0x6a7b49)
  const grassC=color(0xa29b64)
  const shore=color(0xb1a280)
  const hill=color(0x798465)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)
    const z=p.getZ(i)
    const y=heightValues[i]
    p.setY(i,y)
    const variation=.5+.36*Math.sin(x/34+Math.sin(z/49))+.13*Math.cos((z-x)/23)
    const shade=grassA.clone().lerp(grassB,variation).lerp(grassC,random()*.37)
    if(y<1.49) shade.lerp(shore,THREE.MathUtils.clamp((1.7-y)*.75,0,.94))
    if(y>7) shade.lerp(hill,Math.min(.64,(y-7)/45))
    colors.push(shade.r,shade.g,shade.b)
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  scene.add(new THREE.Mesh(geo,standard(0xffffff,{vertexColors:true})))
}

function strip(points,left,right,lift){
  const positions=[]
  const indices=[]
  for(let i=0;i<points.length;i++){
    const road=points[i]
    for(const offset of [left,right]){
      const x=road.x-road.dz*offset
      const z=road.z+road.dx*offset
      positions.push(x,ground(x,z)+lift,z)
    }
    if(i>0){const a=2*(i-1);indices.push(a,a+2,a+1,a+1,a+2,a+3)}
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
function roads(scene){
  const verge=standard(0xa0997c,{side:THREE.DoubleSide})
  const asphalt=standard(0x47484a,{side:THREE.DoubleSide})
  const line=standard(0xe0dacf,{side:THREE.DoubleSide})
  const middle=standard(0xe9c56d,{side:THREE.DoubleSide})
  const markings=[]
  for(const [index,road] of routes.entries()){
    scene.add(new THREE.Mesh(strip(road,-6.5,6.5,.09+index*.012),verge))
    scene.add(new THREE.Mesh(strip(road,-roadHalf,roadHalf,.14+index*.016),asphalt))
    for(const side of [-1,1]) scene.add(new THREE.Mesh(strip(road,side*5.04,side*5.18,.192+index*.016),line))
    for(let i=3;i<road.length-4;i+=5){
      const p=road[i]
      if(index===0 && closestBranch(p.x,p.z)) continue
      markings.push([p.x,ground(p.x,p.z)+.226+index*.016,p.z,.125,.009,3.1,Math.atan2(p.dx,p.dz)])
    }
  }
  instance(scene,new THREE.BoxGeometry(),middle,markings)
}
function closestBranch(x,z){
  return routes.slice(1).some(road=>[road[0],road.at(-1)].some(point=>Math.hypot(x-point.x,z-point.z)<10))
}

function sky(scene){
  const sunDirection=new THREE.Vector3(-.61,.115,-.785).normalize()
  const skyMaterial=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{top:{value:color(0x6a94ab)},horizon:{value:color(0xf2be93)},low:{value:color(0x9d9f9b)},sunDirection:{value:sunDirection}},
    vertexShader:`varying vec3 vDirection; void main(){vDirection=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 vDirection; uniform vec3 top,horizon,low,sunDirection;
      void main(){
        vec3 d=normalize(vDirection); float s=dot(d,sunDirection);
        vec3 c=mix(horizon,top,smoothstep(0.0,.78,d.y));
        c=mix(c,low,1.0-smoothstep(-.26,.025,d.y));
        c+=vec3(.28,.11,.01)*pow(max(s,0.0),12.0);
        float cloud=sin(d.x*34.0+d.z*20.0+sin(d.z*13.0))*sin(d.y*96.0+sin(d.x*10.0));
        c=mix(c,vec3(.83,.63,.48),smoothstep(.42,.93,cloud)*smoothstep(.03,.13,d.y)*(1.0-smoothstep(.22,.46,d.y))*.32);
        c=mix(c,vec3(1.0,.88,.59),smoothstep(.99935,.9997,s));
        gl_FragColor=vec4(c,1.0);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(2110,36,22),skyMaterial)
  mesh.renderOrder=-20
  scene.add(mesh)
}

function lake(scene){
  const uniforms={time:{value:0},blue:{value:color(0x527e86)},bright:{value:color(0x95ada2)},fogColor:{value:color(0xc9b29b)}}
  const material=new THREE.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 world;
      void main(){vec4 p=modelMatrix*vec4(position,1.0);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 world;uniform float time;uniform vec3 blue,bright,fogColor;
      void main(){
        float wave=sin(world.x*.70+world.z*.39+time*1.35)*sin(world.z*.54-world.x*.18-time*.64);
        float wave2=cos(world.z*1.66+sin(world.x*.55)*1.2+time*.77);
        float band=sin(world.x*.047+world.z*.068+wave*.20+time*.12);
        float lightness=.38+(wave*.12)+(wave2*.055)+(band*.1);
        vec3 delta=world-cameraPosition;
        float dist=length(delta);
        float sheen=pow(max(dot(normalize(vec2(-.61,-.79)),normalize(delta.xz)),0.0),7.0);
        vec3 c=mix(blue,bright,lightness);
        c+=vec3(.24,.16,.055)*sheen*max(wave+wave2*.55,0.0)*.49;
        c=mix(c,fogColor,smoothstep(130.0,850.0,dist)*.68);
        gl_FragColor=vec4(c,1.0);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(475,475).rotateX(-Math.PI/2),material)
  mesh.position.set(-16,waterLevel,5)
  scene.add(mesh)
  return uniforms.time
}

function mountains(scene){
  const random=randomGenerator(190)
  const rows=[
    {r:1030,width:185,h:210,shade:0x848a91,count:16},
    {r:815,width:144,h:142,shade:0x686e70,count:17},
    {r:678,width:106,h:105,shade:0x697567,count:16}
  ]
  for(const row of rows){
    const geos=[]
    const colors=[]
    for(let i=0;i<row.count;i++){
      const angle=(i+random()*.47)/row.count*Math.PI*2
      const cx=Math.cos(angle)*row.r
      const cz=Math.sin(angle)*row.r
      const radius=row.width*(.78+random()*.64)
      const height=row.h*(.54+random()*.74)
      const top=[cx+radius*(random()-.5)*.48,height,cz+radius*(random()-.5)*.62]
      const ring=[]
      const feet=[]
      for(let j=0;j<8;j++){
        const phase=j/8*Math.PI*2
        const ridge=radius*(.24+random()*.49)
        const foot=radius*(.85+random()*.36)
        ring.push([cx+Math.cos(phase)*ridge,height*(.39+random()*.28),cz+Math.sin(phase)*ridge])
        feet.push([cx+Math.cos(phase)*foot,-9,cz+Math.sin(phase)*foot])
      }
      for(let j=0;j<8;j++){
        const next=(j+1)%8
        geos.push(...top,...ring[next],...ring[j],...ring[j],...ring[next],...feet[j],...feet[j],...ring[next],...feet[next])
        const shade=color(row.shade).lerp(color(0xc5b4a3),random()*.21)
        for(let k=0;k<9;k++) colors.push(shade.r,shade.g,shade.b)
      }
    }
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(geos,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    scene.add(new THREE.Mesh(geo,standard(0xffffff,{vertexColors:true,side:THREE.DoubleSide})))
  }
}

function vegetation(scene){
  const random=randomGenerator(813)
  const trunks=[],pine=[],crowns=[],stones=[],tufts=[]
  for(let i=0;i<4300;i++){
    const x=(random()-.5)*1220
    const z=(random()-.5)*1220
    const y=ground(x,z)
    const near=closestRoad(x,z).distance
    if(y<1.7 || near<8.8 || (z<-215 && z>-343 && x>-161 && x<165)) continue
    if(i<2700 && random()<.66){
      const scale=.50+random()*1.34
      const rotation=random()*6.28
      trunks.push([x,y+scale*.76,z,.38*scale,scale*1.57,.38*scale,rotation])
      if(z>55 || x<-176 || random()>.48){
        const shade=color(0x57704b).lerp(color(0x8c915a),random()*.48)
        for(let layer=0;layer<3;layer++){
          const span=(2.66-layer*.54)*scale
          pine.push([x,y+(2.72+layer*1.21)*scale,z,span,(2.95-layer*.28)*scale,span,rotation+layer*.28,shade.clone().multiplyScalar(1+layer*.12)])
        }
      }else{
        const shade=color(0x6f824a).lerp(color(0xb19c52),random()*.7)
        crowns.push([x,y+3.2*scale,z,2.32*scale,2.52*scale,2.18*scale,rotation,shade])
        crowns.push([x-.9*scale,y+2.67*scale,z+.33*scale,1.52*scale,1.63*scale,1.53*scale,rotation,shade])
      }
    }else if(random()<.54){
      const scale=.24+random()*1.34
      stones.push([x,y+scale*.17,z,scale,scale*.55,scale*.78,random()*6.28,color(0x858475).lerp(color(0xaba68f),random())])
    }else{
      const scale=.18+random()*.54
      tufts.push([x,y+.35*scale,z,scale,scale*1.46,scale,random()*6.28,color(0x82924e).lerp(color(0xb0a55e),random())])
    }
  }
  instance(scene,new THREE.CylinderGeometry(.38,.52,1,5),standard(0x6d5841),trunks)
  instance(scene,new THREE.ConeGeometry(.56,1,6),standard(0xffffff),pine)
  instance(scene,new THREE.IcosahedronGeometry(1,1),standard(0xffffff),crowns)
  instance(scene,new THREE.DodecahedronGeometry(1,0),standard(0xffffff),stones)
  instance(scene,new THREE.ConeGeometry(.48,1,3),standard(0xffffff),tufts)
}

function town(scene){
  const random=randomGenerator(444)
  const walls=[],roof=[],glass=[],trim=[],pavement=[],posts=[],lamps=[],awnings=[]
  const colors=[0xe6bb88,0xd79570,0xe0ce9e,0xbfc4ad,0xcd8e70,0xd4a176,0xf1dfb4]
  const roofColors=[0x844d3d,0x916149,0x5e5450,0xa0634e]
  const obstacles=[]
  for(const z of [-298,-326,-265]){
    for(let i=0;i<15;i++){
      if((z===-265 && [2,7,8,12].includes(i)) || (z===-298 && [1,6,11].includes(i))) continue
      const x=-139+i*20+random()*3
      const near=closestRoad(x,z).distance
      if(near<10.3) continue
      const y=ground(x,z)
      const w=10+random()*5, depth=6.5+random()*1.8
      const floors=2+Math.floor(random()*3)
      const height=2.7*floors+.55
      walls.push([x,y+height/2,z,w,height,depth,0,color(colors[Math.floor(random()*colors.length)])])
      roof.push([x,y+height+1.13,z,w+1,2.35,depth+1.1,0,color(roofColors[Math.floor(random()*roofColors.length)])])
      obstacles.push({x,z,w:w/2+.4,d:depth/2+.4})
      for(const side of [-1,1]){
        const facade=z+side*(depth/2+.03)
        for(let level=0;level<floors;level++){
          for(let col=-1;col<=1;col++){
            const wx=x+col*w*.265
            const wy=y+1.65+level*2.62
            const windowShade=level===0?0x755f42:random()<.33?0xb29a62:0x4e6262
            trim.push([wx,wy,facade,1.73,1.85,.10,0,color(0xd5c4a4)])
            glass.push([wx,wy,facade+side*.064,1.43,1.57,.06,0,color(windowShade)])
          }
        }
        if(z===-298 || z===-326) awnings.push([x,y+2.75,facade+side*.62,w*.78,.19,1.38,0,color(i%2?0x794938:0x6b7350)])
      }
    }
  }
  for(let x=-134;x<155;x+=14){
    for(const z of [-301.55,-319.7]){
      const y=ground(x,z)
      pavement.push([x,y+.08,z,14,.26,1.7])
      if(Math.round(x)%3===0){
        posts.push([x,y+2.15,z,.13,4.2,.13])
        lamps.push([x,y+4.20,z,.47,.24,.47])
      }
    }
  }
  for(let x=-35;x<=37;x+=13){
    const z=-233
    const y=ground(x,z)
    posts.push([x,y+2.14,z,.14,4.27,.14])
    lamps.push([x,y+4.3,z,.52,.24,.52])
  }
  const box=new THREE.BoxGeometry()
  instance(scene,box,standard(0xffffff),walls)
  const roofGeometry=new THREE.CylinderGeometry(.67,.67,1,3).rotateZ(Math.PI/2).rotateX(Math.PI/2)
  roofGeometry.computeBoundingBox()
  const bounds=roofGeometry.boundingBox
  const middle=bounds.getCenter(new THREE.Vector3())
  const extents=bounds.getSize(new THREE.Vector3())
  roofGeometry.translate(-middle.x,-middle.y,-middle.z).scale(1/extents.x,1/extents.y,1/extents.z)
  instance(scene,roofGeometry,standard(0xffffff,{flatShading:true}),roof)
  instance(scene,box,standard(0xffffff),trim)
  instance(scene,box,standard(0xffffff,{roughness:.62}),glass)
  instance(scene,box,standard(0xffffff),awnings)
  instance(scene,box,standard(0xa59c89),pavement)
  instance(scene,box,standard(0x5c655b),posts)
  instance(scene,box,standard(0xffd899,{emissive:0xf8aa4d,emissiveIntensity:.9}),lamps)
  return obstacles
}

function roadside(scene){
  const rails=[],posts=[],boards=[]
  const box=new THREE.BoxGeometry()
  for(const [ri,route] of routes.entries()){
    if(ri===1) continue
    for(let i=2;i<route.length-2;i+=2){
      const p=route[i]
      const closeToLake=lakeFactor(p.x,p.z)<1.42
      const highUp=ground(p.x,p.z)>13 && i%50<37
      if(!closeToLake && !highUp) continue
      const side=ri===2?-1:1
      const x=p.x-p.dz*6.6*side,z=p.z+p.dx*6.6*side
      const y=ground(x,z)
      if(y<.4||closestBranch(p.x,p.z)) continue
      const next=route[i+2]
      const nx=next.x-next.dz*6.6*side,nz=next.z+next.dx*6.6*side
      const length=Math.hypot(nx-x,nz-z)
      const yaw=Math.atan2(nx-x,nz-z)
      posts.push([x,y+.63,z,.15,1.25,.15])
      rails.push([(x+nx)/2,(y+ground(nx,nz))/2+.82,(z+nz)/2,.14,.24,length+.05,yaw])
    }
  }
  instance(scene,box,standard(0x928d79),posts)
  instance(scene,box,standard(0xc8bfaa,{metalness:.25}),rails)
  for(const [i,destination] of destinations.entries()){
    const point=destination.point
    const side=i===1?1:-1
    const x=point.x-point.dz*7.8*side+point.dx*31
    const z=point.z+point.dx*7.8*side+point.dz*31
    const y=ground(x,z)
    if(y<.5) continue
    const yaw=Math.atan2(point.dx,point.dz)
    const canvas=document.createElement('canvas')
    canvas.width=512
    canvas.height=128
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#344338'
    ctx.fillRect(0,0,512,128)
    ctx.strokeStyle='#d5ceaa'
    ctx.lineWidth=6
    ctx.strokeRect(10,10,492,108)
    ctx.fillStyle='#fff2cf'
    ctx.font='bold 39px Tahoma, sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText(['LAKE TOWN','LAKESIDE ROAD','SUMMIT VIEW'][i],256,65,452)
    const texture=new THREE.CanvasTexture(canvas)
    texture.colorSpace=THREE.SRGBColorSpace
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.5,1.38),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}))
    sign.position.set(x,y+2.45,z)
    sign.rotation.y=yaw+Math.PI
    scene.add(sign)
    for(const offset of [-1.9,1.9]) boards.push([x+point.dz*offset,y+1.24,z-point.dx*offset,.12,2.5,.12])
  }
  instance(scene,box,standard(0x8d8e7b),boards)
  const docks=[]
  for(const [x,z,angle] of [[-58,-178,.12],[164,-35,-1.54],[-113,132,2.42]]){
    const y=.5
    docks.push([x,y,z,3.4,.27,18,angle])
    for(const end of [-1,1]) for(const side of [-1,1]){
      const px=x+Math.sin(angle)*end*7+Math.cos(angle)*side*1.43
      const pz=z+Math.cos(angle)*end*7-Math.sin(angle)*side*1.43
      docks.push([px,.33,pz,.26,1.1,.26,angle])
    }
  }
  instance(scene,box,standard(0x9b7551),docks)
}

export function buildWorld(scene){
  scene.fog=new THREE.FogExp2(0xc3ae99,.00120)
  sky(scene)
  terrain(scene)
  const waterTime=lake(scene)
  mountains(scene)
  roads(scene)
  const obstacles=town(scene)
  vegetation(scene)
  roadside(scene)
  scene.add(new THREE.HemisphereLight(0xffeed7,0x7c8478,1.25))
  const sun=new THREE.DirectionalLight(0xffd8a0,2.25)
  sun.position.set(-160,96,-205)
  scene.add(sun)
  return {waterTime,obstacles,sun}
}

