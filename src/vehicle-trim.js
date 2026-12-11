import * as THREE from 'three'
import {addMesh,addSideBand,link,polygon,stroke} from './vehicle-surfaces.js'

const {lerp}=THREE.MathUtils
const mirror=(points,sign)=>points.map(([x,y])=>[x*sign,y])
const box=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]]
const ellipse=(x,y,rx,ry)=>Array.from({length:20},(_,i)=>{
  const angle=i*Math.PI/10
  return [x+Math.cos(angle)*rx,y+Math.sin(angle)*ry]
})

const lamps={
  m3:{front:[[.47,.88],[.51,.97],[.76,.985],[.96,.943],[.89,.806],[.65,.799]], drl:[[.51,.893],[.59,.847],[.68,.85],[.74,.914],[.826,.859],[.884,.876],[.927,.938]], rear:[[.37,.89],[.95,.966],[.91,.775],[.71,.753],[.56,.83],[.39,.822]]},
  m5:{front:[[.46,.871],[.50,.96],[.94,.968],[.98,.91],[.89,.822],[.71,.789]],drl:[[.51,.912],[.54,.846],[.70,.85],[.74,.932],[.785,.859],[.89,.865],[.946,.91]],rear:[[.31,.925],[.95,.958],[.91,.776],[.75,.733],[.64,.853],[.32,.851]]},
  x1:{front:[[.47,.892],[.50,.981],[.93,.970],[.973,.92],[.938,.767],[.77,.819],[.62,.818]],drl:[[.49,.942],[.61,.89],[.64,.838],[.73,.84],[.78,.889],[.89,.85],[.934,.80]],rear:[[.33,.882],[.94,.977],[.955,.847],[.9,.692],[.812,.826],[.36,.798]]},
  x2:{front:[[.47,.897],[.52,.98],[.945,.971],[.977,.909],[.926,.786],[.795,.821],[.61,.817]],drl:[[.49,.928],[.62,.863],[.696,.856],[.727,.91],[.807,.857],[.911,.858],[.95,.924]],rear:[[.42,.875],[.94,.974],[.972,.923],[.888,.771],[.765,.796],[.693,.87],[.46,.807]]},
  x3:{front:[[.46,.91],[.47,.963],[.94,.982],[.976,.915],[.90,.81],[.60,.807]],drl:[[.52,.944],[.54,.852],[.66,.844],[.73,.923],[.78,.855],[.90,.855],[.943,.904]],rear:[[.35,.925],[.94,.968],[.96,.813],[.88,.744],[.7,.764],[.64,.841],[.37,.811]]},
  x4:{front:[[.49,.920],[.51,.979],[.96,.975],[.98,.923],[.90,.844],[.70,.829]],drl:[[.52,.943],[.60,.864],[.69,.864],[.73,.922],[.79,.867],[.91,.876],[.95,.922]],rear:[[.25,.921],[.93,.975],[.981,.936],[.905,.831],[.70,.818],[.35,.864]]},
  x5:{front:[[.52,.823],[.52,.950],[.94,.967],[.97,.902],[.91,.794],[.65,.774]],drl:[[.56,.894],[.65,.847],[.71,.864],[.76,.929],[.788,.851],[.89,.85],[.943,.897]],rear:[[.25,.917],[.93,.98],[.97,.894],[.9,.752],[.63,.772],[.51,.834],[.25,.825]]},
  z4:{front:[[.64,.78],[.72,.977],[.938,.984],[.991,.92],[.923,.76],[.84,.714]],drl:[[.73,.910],[.78,.83],[.859,.803],[.938,.889]],rear:[[.33,.91],[.93,.983],[.972,.932],[.852,.75],[.37,.799]]},
  i8:{front:[[.45,.865],[.54,.98],[.95,.961],[.98,.882],[.894,.798],[.67,.821]],drl:[[.49,.884],[.68,.854],[.84,.854],[.95,.928]],rear:[[.33,.941],[.56,.922],[.73,.782],[.89,.849],[.965,.969],[.986,.844],[.883,.747],[.72,.691],[.54,.83],[.35,.86]]},
  golf:{front:[[.40,.929],[.44,.987],[.94,.979],[.98,.915],[.891,.795],[.75,.82],[.63,.866]],drl:[[.43,.947],[.60,.914],[.73,.889],[.80,.844],[.9,.862],[.953,.922]],rear:[[.32,.921],[.935,.976],[.962,.851],[.89,.762],[.63,.762],[.56,.837],[.33,.827]]},
  amg:{front:[[.47,.814],[.56,.944],[.83,.989],[.953,.958],[.942,.854],[.784,.761],[.65,.74]],drl:[[.52,.824],[.64,.811],[.78,.83],[.90,.916]],rear:[[.27,.925],[.965,.956],[.953,.874],[.80,.814],[.40,.822],[.26,.861]]},
  mustang:{front:[[.47,.86],[.48,.981],[.916,.975],[.961,.905],[.91,.789],[.69,.797]],drl:[[.51,.88],[.92,.868]]},
  gtr:{front:[[.49,.79],[.56,.97],[.83,.992],[.952,.927],[.936,.828],[.72,.769]],drl:[[.55,.821],[.67,.818],[.744,.868],[.81,.917],[.90,.926]]},
  rx7:{front:[[.56,.63],[.65,.75],[.94,.76],[.952,.653],[.82,.596],[.66,.596]],drl:[[.60,.653],[.85,.653],[.94,.703]]},
  ae85:{front:[[.55,.54],[.94,.54],[.94,.723],[.55,.723]],drl:[[.61,.647],[.91,.647]]},
  ferrari:{front:[[.61,.72],[.69,.985],[.872,.998],[.971,.92],[.89,.749],[.77,.675]],drl:[[.70,.756],[.78,.808],[.844,.87],[.919,.943]]}
}

const kidney={
  m3:[[.035,.888],[.205,.967],[.431,.974],[.477,.88],[.447,.371],[.337,.235],[.113,.268],[.047,.375]],
  m5:[[.024,.925],[.128,.987],[.397,.969],[.481,.867],[.434,.673],[.30,.63],[.04,.655]],
  x1:[[.025,.916],[.123,.976],[.417,.955],[.491,.847],[.456,.617],[.354,.525],[.08,.557],[.024,.667]],
  x2:[[.023,.919],[.117,.974],[.423,.926],[.491,.839],[.457,.632],[.359,.554],[.045,.581]],
  x3:[[.032,.936],[.137,.993],[.395,.964],[.468,.865],[.427,.633],[.29,.60],[.035,.64]],
  x4:[[.027,.926],[.123,.983],[.421,.959],[.478,.868],[.425,.652],[.15,.613],[.037,.674]],
  x5:[[.026,.937],[.143,.976],[.459,.956],[.527,.872],[.489,.605],[.375,.531],[.039,.575]],
  z4:[[.021,.709],[.111,.791],[.475,.788],[.617,.69],[.496,.508],[.24,.462],[.047,.484]],
  i8:[[.029,.747],[.144,.841],[.42,.856],[.50,.764],[.422,.58],[.28,.569],[.045,.591]]
}

function scaled(points,sx,sy=sx) {
  const center=points.reduce(([ax,ay],[x,y])=>[ax+x/points.length,ay+y/points.length],[0,0])
  return points.map(([x,y])=>[lerp(center[0],x,sx),lerp(center[1],y,sy)])
}

function scan(points,axis,level) {
  const found=[]
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length]
    if((a[axis]>level)===(b[axis]>level)) continue
    found.push(lerp(a[1-axis],b[1-axis],(level-a[axis])/(b[axis]-a[axis])))
  }
  return found.sort((a,b)=>a-b)
}

function fascia(group,body,materials,front) {
  const project=(x,y,depth)=>body.fascia(front,x,y,depth)
  function panel(points,material,depth=.009) {
    return polygon(group,points,(x,y)=>project(x,y,depth),material,8)
  }
  function line(points,material,radius=.011,depth=.018,closed=false) {
    return stroke(group,points,(x,y)=>project(x,y,depth),material,radius,closed)
  }
  function ring(x,y,rx,ry,outer,inner) {
    panel(ellipse(x,y,rx,ry),outer,.013)
    if(inner) panel(ellipse(x,y,rx*.71,ry*.72),inner,.019)
  }
  function grille(outline,{edge=materials.trim,inset=materials.intake,bars=null,count=6,tint=materials.slats}={}) {
    panel(outline,edge,.012)
    const inside=scaled(outline,.935,.87)
    panel(inside,inset,.017)
    if(!bars) return
    const axis=bars==='vertical'?0:1
    const range=inside.map(point=>point[axis])
    for(let i=0;i<count;i++){
      const level=lerp(Math.min(...range),Math.max(...range),(i+1)/(count+1))
      const hits=scan(inside,axis,level)
      if(hits.length<2) continue
      const a=lerp(hits[0],hits[1],.048),b=lerp(hits[0],hits[1],.952)
      line(axis===0?[[level,a],[level,b]]:[[a,level],[b,level]],tint,.009,.021)
    }
  }
  return {panel,line,ring,grille}
}

function addBadge(front,rear,materials,car){
  if(car.brand==='BMW'){
    front.ring(0,.979,.046,.067,materials.rim,materials.badgeBlue)
    rear.ring(0,.874,.040,.063,materials.rim,materials.badgeBlue)
    front.panel([[0,.979],[0,1.016],[.023,.997],[.024,.979]],materials.chalk,.028)
    front.panel([[0,.979],[-.025,.979],[-.023,.959],[0,.942]],materials.chalk,.028)
  }else if(car.style==='amg'){
    front.ring(0,.613,.082,.118,materials.rim,materials.intake)
    for(const direction of [[0,.700],[-.048,.555],[.048,.555]]) front.line([[0,.613],direction],materials.rim,.007)
  }else if(car.style==='ferrari'){
    front.panel([[-.033,.903],[.033,.903],[.029,.989],[-.029,.989]],materials.yellow,.024)
    rear.panel([[-.023,.895],[.023,.895],[.023,.951],[-.023,.951]],materials.rim,.021)
  }else{
    front.ring(0,.878,.053,.052,materials.rim,materials.trim)
    rear.ring(0,.850,.040,.052,materials.rim,materials.trim)
  }
}

export function addFascia(group,body,materials,car) {
  const front=fascia(group,body,materials,true)
  const rear=fascia(group,body,materials,false)
  const style=car.style
  const trim=car.trim
  const lamp=lamps[style]
  const isLevin=trim==='levin'
  const isNismo=trim==='nismo'
  const shape=body.profile
  const primaryLeds=style==='ae85'?materials.amber:materials.led
  const kidneys=kidney[style]
  const lowLip=[[-.91,.141],[-.79,.216],[.79,.216],[.91,.141],[.76,.071],[-.76,.071]]
  front.panel(lowLip,materials.trim)
  const integrated=style==='ferrari'||style==='rx7'||style==='ae85'
  if(style==='amg'){
    front.grille([[-.68,.625],[-.55,.773],[.55,.773],[.68,.625],[.53,.268],[.34,.209],[-.34,.209],[-.53,.268]],{edge:materials.rim,bars:'vertical',count:13,tint:materials.rim})
  }else if(style==='mustang'){
    front.grille([[-.505,.787],[-.41,.877],[.41,.877],[.505,.787],[.423,.537],[.34,.511],[-.34,.511],[-.423,.537]],{bars:'horizontal',count:5})
    front.grille([[-.63,.381],[.63,.381],[.53,.19],[-.53,.19]],{bars:'horizontal',count:3})
  }else if(style==='gtr'){
    front.grille([[-.512,.847],[-.413,.902],[.413,.902],[.512,.847],[.426,.706],[-.426,.706]],{edge:materials.trim,bars:'horizontal',count:4})
    front.grille([[-.686,.568],[.686,.568],[.597,.286],[.478,.213],[-.478,.213],[-.597,.286]],{edge:materials.trim,bars:'horizontal',count:6})
    front.panel([[-.66,.549],[.66,.549],[.57,.683],[-.57,.683]],isNismo?materials.trim:materials.paint,.014)
  }else if(style==='golf'){
    front.grille(box(-.70,.805,.70,.954),{bars:'horizontal',count:2})
    front.grille([[-.90,.535],[.90,.535],[.854,.334],[.69,.211],[-.69,.211],[-.854,.334]],{bars:'horizontal',count:4})
    front.line([[-.92,.928],[-.63,.932],[0,.927],[.63,.932],[.92,.928]],materials.tail,.013,.032)
  }else if(style==='ae85'){
    front.panel(box(-.958,.20,.958,.562),materials.trim)
    if(isLevin) front.grille(box(-.44,.696,.44,.937),{bars:'horizontal',count:3})
    front.grille(box(-.54,.381,.54,.644),{bars:'horizontal',count:3})
    front.line([[-.95,.49],[.95,.49]],materials.slats,.012)
  }else if(style==='rx7'){
    front.grille([[-.53,.473],[.53,.473],[.48,.233],[.34,.166],[-.34,.166],[-.48,.237]],{bars:'horizontal',count:3})
  }else if(style==='ferrari'){
    for(const sign of [-1,1]) front.grille(mirror([[.185,.49],[.86,.59],[.941,.416],[.805,.268],[.536,.19],[.259,.226]],sign),{bars:'horizontal',count:3})
    front.panel([[-.25,.30],[0,.397],[.25,.30],[.21,.178],[0,.231],[-.21,.178]],materials.trim,.013)
  }else if(style!=='m3'){
    front.grille([[-.69,.517],[.69,.517],[.57,.198],[-.57,.198]],{bars:'horizontal',count:4})
  }

  for(const sign of [-1,1]){
    if(kidneys){
      const edge=trim==='m3cs'?materials.redAccent:trim==='m5cs'?materials.bronze:style==='i8'?materials.badgeBlue:style==='m3'?materials.trim:materials.rim
      front.grille(mirror(kidneys,sign),{edge,bars:style==='m3'?'horizontal':'vertical',count:style==='m3'?6:7})
    }
    if(!integrated && style!=='golf'){
      const vent=[[.58,.632],[.958,.694],[.942,.413],[.837,.233],[.686,.258],[.71,.45]]
      front.grille(mirror(vent,sign),{bars:'horizontal',count:3})
    }
    const levinLight=[[.475,.728],[.921,.728],[.941,.936],[.472,.957]]
    const head=mirror(isLevin?levinLight:lamp.front,sign)
    front.panel(head,materials.trim,.020)
    front.panel(scaled(head,.91,.77),materials.headGlass,.026)
    if(isLevin){
      front.panel(mirror(box(.53,.782,.81,.9),sign),materials.chalk,.031)
      front.panel(mirror(box(.823,.782,.902,.9),sign),materials.amber,.031)
    }
    if(style==='mustang'){
      for(let i=0;i<3;i++){
        const x=.56+i*.123
        front.panel(mirror([[x,.831],[x+.064,.831],[x+.119,.944],[x+.05,.944]],sign),primaryLeds,.031)
      }
    }else{
      front.line(mirror(lamp.drl,sign),primaryLeds,style==='rx7'?.009:.013,.035)
      if(!integrated||style==='ferrari'){
        const beamX=style==='ferrari'?.803:.744
        front.ring(beamX*sign,.892,.029,.042,materials.intake,materials.mirror)
      }
      if(style==='ferrari'){
        for(let i=0;i<4;i++) front.ring((.76+i*.042)*sign,.756+i*.06,.013,.025,materials.led)
      }
    }
    if(lamp.rear){
      const back=mirror(lamp.rear,sign)
      rear.panel(back,materials.tailGlass,.018)
      const hi=scaled(back,.965,.56)
      rear.line(hi,materials.tail,.014,.027)
      if(style==='x5'||style==='x4'||style==='m3'){
        rear.line(mirror([[.39,.853],[.69,.85],[.878,.893]],sign),materials.tail,.011,.027)
      }
    }
  }

  if(style==='mustang'){
    rear.panel(box(-.89,.598,.89,.977),materials.intake)
    for(const s of [-1,1]) for(let i=0;i<3;i++){
      const x=.48+i*.148
      const slash=[[x,.691],[x+.088,.70],[x+.124,.883],[x+.04,.911]]
      rear.panel(mirror(slash,s),materials.tailGlass,.023)
      rear.line(mirror([[x+.034,.724],[x+.064,.86]],s),materials.tail,.019,.028)
    }
  }
  if(['gtr','ferrari','rx7'].includes(style)){
    const two=style!=='ferrari'
    if(style==='rx7') rear.panel([[-.89,.933],[.89,.933],[.92,.807],[.82,.558],[-.82,.558],[-.92,.807]],materials.intake)
    for(const sign of [-1,1]){
      const circles=two?[.58,.812]:[.785]
      for(const center of circles){
        const narrow=style==='rx7'
        const r=narrow?.084:style==='ferrari'?.110:.098
        const y=narrow?.147:style==='ferrari'?.187:.167
        rear.ring(sign*center,.795,r+.024,y+.028,materials.tailGlass,materials.intake)
        rear.line(ellipse(sign*center,.795,r,y),materials.tail,.018,.027,true)
        if(!narrow) rear.line([[sign*(center-.042),.796],[sign*(center+.052),.796]],materials.slats,.008,.027)
      }
    }
  }
  if(style==='ae85'){
    rear.panel(box(-.951,.25,.951,.509),materials.trim)
    for(const sign of [-1,1]){
      rear.panel(mirror(box(.31,.595,.94,.863),sign),materials.tailGlass,.019)
      rear.panel(mirror(box(.36,.64,.80,.798),sign),materials.tail,.022)
      rear.panel(mirror(box(.804,.64,.907,.798),sign),materials.amber,.022)
      rear.line(mirror([[.34,.723],[.92,.723]],sign),materials.trim,.013,.028)
    }
  }
  rear.panel([[-.89,.195],[-.70,.396],[.7,.396],[.89,.195],[.66,.093],[-.66,.093]],materials.trim)
  rear.panel(box(-.188,.450,.188,.628),materials.intake,.017)
  rear.panel(box(-.164,.476,.164,.605),materials.plate,.023)
  rear.panel(box(-.151,.476,-.124,.605),materials.badgeBlue,.025)
  const plateLetters=[[-.07,.544],[0,.544],[.073,.544]]
  for(const [x,y] of plateLetters) rear.panel(box(x-.020,y-.019,x+.02,y+.019),materials.trim,.029)
  for(const sign of [-1,1]){
    rear.line(mirror([[.66,.439],[.88,.45]],sign),materials.tailGlass,.014,.025)
    if(style==='ae85' && sign===1) continue
    const outlets=['m3','m5','mustang','gtr'].includes(style)?[.54,.695]:[.74]
    for(const outlet of outlets){
      const r=style==='ae85'?.049:style==='amg'?.067:.065
      rear.ring(sign*outlet,.228,r,style==='amg'?.093:.104,materials.rim,materials.intake)
    }
    if(['ferrari','i8','gtr','m3'].includes(style)){
      for(let i=0;i<3;i++){
        const x=sign*(.15+i*.085)
        rear.line([[x,.13],[x,.293]],materials.intake,.012,.021)
      }
    }
  }
  if(isNismo){
    front.line([[-.91,.126],[-.64,.093],[.64,.093],[.91,.126]],materials.redAccent,.014,.028)
    rear.line([[-.886,.133],[-.58,.097],[.58,.097],[.886,.133]],materials.redAccent,.014,.027)
  }
  if(trim==='darkHorse'||trim==='m3cs'||trim==='pista') front.line([[-.89,.148],[-.64,.082],[.64,.082],[.89,.148]],materials.aeroBlack,.026,.028)
  addBadge(front,rear,materials,car)
}

export function addAccentPanels(group,body,materials,car) {
  const style=car.style
  const trim=car.trim
  const top=(t,u,h=.005)=>body.hood(t,u,h)
  const side=(sign,t,v,h=.006)=>body.flank(sign,t,v,h)
  const suv=body.profile.cladding&&!body.profile.straight
  const frontDoor=body.profile.roof[0][0]
  const rearDoor=body.profile.doors===4?.78:style==='ae85'?.64:.70
  for(const sign of [-1,1]){
    const flank=(t,v,h)=>side(sign,t,v,h)
    const hood=(t,u,h)=>top(t,sign*u,h)
    if(suv){
      for(const axle of [body.frontAxle,body.rearAxle]){
        const center=.5-axle/body.length
        const span=(body.radius+.071)/body.length
        const trim=[]
        for(let i=0;i<=20;i++){
          const t=center-span+span*2*i/20
          trim.push([t,.02])
        }
        stroke(group,trim,(t,v)=>flank(t,v,.014),materials.cladding,.026)
      }
    }
    if(style==='ae85'){
      addSideBand(group,body,materials.cladding,sign,.011,.995,.432,.504)
    }else if(suv||style==='i8'){
      const skirt=[[.258,.022],[.744,.022],[.758,.19],[.273,.205]]
      polygon(group,skirt,(t,v)=>flank(t,v,.008),materials.cladding,12)
    }
    const doors=body.profile.doors===4?[frontDoor+.011,.545,rearDoor]:[frontDoor+.035,rearDoor]
    for(const door of doors){
      stroke(group,[[door-.014,.96],[door+.006,.8],[door+.018,.41],[door+.009,.155]],(t,v)=>flank(t,v,.002),materials.seam,.0045)
    }
    const lowerDoor=[[doors[0]+.01,.16],[.52,.122],[doors.at(-1)+.009,.155]]
    stroke(group,lowerDoor,(t,v)=>flank(t,v,.009),materials.seam,.005)
    for(const handle of body.profile.doors===4?[.504,.696]:[rearDoor-.051]){
      const w=style==='ae85'?.029:.023
      const grip=style==='i8'?materials.trim:materials.windowTrim
      stroke(group,[[handle-w,.827],[handle+w,.839]],(t,v)=>flank(t,v,.013),grip,style==='ae85'?.012:.013)
    }
    const footPoint=body.hood(frontDoor+.049,sign*.924,.03)
    const mirrorPoint=[footPoint[0]+sign*.104,footPoint[1]+.051,footPoint[2]-.025]
    link(group,footPoint,mirrorPoint,.039,.049,materials.trim)
    const mirrorBody=addMesh(group,new THREE.SphereGeometry(1,18,9),materials.paint,mirrorPoint)
    mirrorBody.scale.set(.109,.051,.086)
    const lens=addMesh(group,new THREE.SphereGeometry(1,16,7),materials.mirror,[mirrorPoint[0],mirrorPoint[1],mirrorPoint[2]-.043])
    lens.scale.set(.075,.036,.043)

    if(['ferrari','i8','amg','z4'].includes(style)){
      const scoop=style==='ferrari'?[[.678,.76],[.762,.85],[.777,.47],[.726,.21],[.689,.35]]:
        style==='i8'?[[.571,.64],[.767,.905],[.835,.79],[.771,.472],[.604,.38]]:
        [[.311,.80],[.384,.795],[.36,.54],[.316,.56]]
      polygon(group,scoop,(t,v)=>flank(t,v,.010),materials.intake,11)
      if(style==='i8') stroke(group,[[.591,.37],[.743,.42],[.819,.703]],(t,v)=>flank(t,v,.016),materials.badgeBlue,.019)
      if(style==='ferrari') stroke(group,[[.685,.77],[.739,.825],[.772,.83]],(t,v)=>flank(t,v,.015),materials.paint,.023)
    }
    if(['ferrari','z4','i8','gtr'].includes(style)){
      const head=style==='ferrari'?[[.014,.743],[.04,.895],[.194,.962],[.151,.824],[.071,.687]]:
        style==='z4'?[[.014,.729],[.059,.963],[.155,.958],[.123,.831]]:
        style==='gtr'?[[.032,.704],[.1,.931],[.175,.935],[.133,.826]]:
        [[.018,.511],[.058,.917],[.095,.944],[.068,.719]]
      polygon(group,head,(t,u)=>hood(t,u,.009),materials.headGlass,10)
      const strip=style==='ferrari'?[[.038,.794],[.127,.876],[.175,.939]]:head.slice(0,3)
      stroke(group,strip,(t,u)=>hood(t,u,.014),materials.led,.010)
    }
    if((style==='ae85'&&trim!=='levin')||style==='rx7'){
      const lid=[[.062,.49],[.060,.895],[.169,.922],[.172,.488]]
      polygon(group,lid,(t,u)=>hood(t,u,.010),materials.paint,8)
      stroke(group,lid,(t,u)=>hood(t,u,.011),materials.seam,style==='ae85'?.009:.0065,true)
    }
    if(['m3','m5','mustang','gtr','x5'].includes(style)){
      stroke(group,[[.046,.31],[.153,.38],[frontDoor-.03,.433]],(t,u)=>hood(t,u,.008),materials.paint,.018)
    }
    if(style==='i8'){
      polygon(group,[[.012,0],[.025,.195],[.229,.55],[.306,.50],[.276,0]],(t,u)=>hood(t,u,.011),materials.trim,10)
    }
    if(style==='mustang'){
      const vent=trim==='darkHorse'?materials.aeroBlack:materials.intake
      polygon(group,[[.129,.261],[.137,.456],[.198,.482],[.206,.292]],(t,u)=>hood(t,u,.011),vent,8)
    }
  }
  if(style==='ferrari'){
    polygon(group,[[.746,-.54],[.746,.54],[.903,.46],[.91,-.46]],(t,u)=>top(t,u,.009),materials.engineGlass,8)
    for(let i=0;i<5;i++) stroke(group,[[.81+i*.016,-.35],[.81+i*.016,.35]],(t,u)=>top(t,u,.015),materials.trim,.009)
  }
  if(style==='gtr'||style==='rx7'||trim==='darkHorse'){
    const t=.934
    const height=trim==='nismo'?.246:trim==='spiritR'?.229:trim==='darkHorse'?.147:style==='gtr'?.147:.119
    const wing=[[t-.031,-.88],[t-.031,.88],[t+.014,.87],[t+.025,.72],[t+.025,-.72],[t+.014,-.87]]
    for(const sign of [-1,1]){
      link(group,top(t,sign*.64),top(t-.006,sign*.64,height),.053,.134,materials.trim)
    }
    const blade=(q,u,offset=0)=>top(q,u,height+offset+(.026*(1-u*u)))
    const finish=['nismo','darkHorse'].includes(trim)?materials.carbon:materials.paint
    polygon(group,wing,blade,finish,12)
    stroke(group,wing,blade,finish,.022,true)
  }
  addFactoryDetails(group,body,materials,trim,top,side)
}

function addFactoryDetails(group,body,materials,trim,top,side){
  if(!trim) return
  const paintTop=(outline,material,lift=.012)=>polygon(group,outline,(t,u)=>top(t,u,lift),material,13)
  const hoodLine=(points,material,radius=.010)=>stroke(group,points,(t,u)=>top(t,u,.018),material,radius)
  if(trim==='m3cs'){
    paintTop([[.054,-.46],[.056,.46],[.271,.54],[.307,.40],[.307,-.40],[.271,-.54]],materials.carbon)
    for(const s of [-1,1]) hoodLine([[.091,s*.40],[.208,s*.46],[.286,s*.43]],materials.aeroBlack)
    paintTop([[.929,-.77],[.929,.77],[.965,.75],[.970,-.75]],materials.carbon,.034)
  }
  if(trim==='m5cs'){
    for(const s of [-1,1]){
      paintTop([[.122,s*.26],[.152,s*.51],[.196,s*.48],[.202,s*.30]],materials.carbon)
      for(let i=0;i<3;i++) hoodLine([[.146+i*.015,s*.29],[.154+i*.015,s*.44]],materials.intake,.006)
    }
    paintTop([[.926,-.83],[.926,.83],[.961,.83],[.97,-.83]],materials.carbon,.029)
  }
  if(trim==='darkHorse'){
    for(const s of [-1,1]){
      paintTop([[.028,s*.14],[.050,s*.54],[.215,s*.45],[.253,s*.20]],materials.aeroBlack)
      const accent=[[.359,.74],[.392,.72],[.413,.587],[.374,.60]]
      polygon(group,accent,(t,h)=>side(s,t,h,.016),materials.darkRim,8)
    }
  }
  if(trim==='nismo'){
    for(const s of [-1,1]){
      const fender=[[.14,s*.83],[.153,s*.925],[.24,s*.93],[.232,s*.85]]
      paintTop(fender,materials.carbon)
      for(let i=0;i<4;i++) hoodLine([[.159+i*.02,s*.86],[.164+i*.02,s*.913]],materials.intake,.006)
      const sideLine=[[.27,.076],[.46,.065],[.67,.065],[.722,.122]]
      stroke(group,sideLine,(t,h)=>side(s,t,h,.016),materials.redAccent,.012)
    }
  }
  if(trim==='spiritR'){
    for(const s of [-1,1]){
      const sill=[[.307,.128],[.68,.131],[.738,.201],[.722,.082],[.320,.064]]
      polygon(group,sill,(t,h)=>side(s,t,h,.013),materials.carbon,13)
    }
  }
  if(trim==='levin'){
    for(const s of [-1,1]) hoodLine([[.052,s*.49],[.110,s*.49],[.277,s*.53]],materials.seam,.005)
    hoodLine([[.052,-.49],[.052,.49]],materials.seam,.005)
  }
  if(trim==='pista'){
    paintTop([[.029,-.62],[.029,.62],[.064,.655],[.126,.402],[.145,0],[.126,-.402],[.064,-.655]],materials.aeroBlack)
    paintTop([[.115,-.172],[.115,.172],[.278,.151],[.278,-.151]],materials.chalk,.021)
    for(const s of [-1,1]){
      paintTop([[.13,s*.054],[.13,s*.102],[.283,s*.100],[.283,s*.05]],materials.blueStripe,.025)
      paintTop([[.799,s*.065],[.799,s*.108],[.959,s*.116],[.959,s*.065]],materials.blueStripe,.021)
    }
    paintTop([[.934,-.83],[.934,.83],[.968,.76],[.970,-.76]],materials.paint,.058)
  }
}


