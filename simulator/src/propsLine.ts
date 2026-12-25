import * as T from 'three'
import {Kit, contacts, ink, pi, blue, amber, orange, black, steel, sides, canvas, texture} from './propsKit'
import {sack} from './propsCargo'
import {sites,type Game} from './model'

function station(scene:T.Scene){
  const rig=new Kit()
  const table=new Kit()
  for(const s of sides){
    for(const t of sides){
      table.b(ink,.642*s,.511,.473*t,.089,1.022,.089)
      table.b(steel,.642*s,.07,.473*t,.114,.124,.111)
    }
    table.b(blue,0,.29,s*.476,1.313,.085,.065)
    table.b(amber,s*.66,1.083,0,.054,.038,1.086)
    rig.b(blue,.731*s,1.47,-.56,.162,2.94,.173,.017)
    rig.b(ink,.731*s,.065,0,.168,.124,1.414)
    rig.b(amber,.731*s,.386,-.56,.184,.726,.196)
    rig.b(blue,.731*s,2.815,0,.155,.157,1.313)
    rig.b(blue,.731*s,2.607,-.264,.114,.094,.792,0,-.663)
    rig.b(ink,.386*s,2.684,0,.071,.125,1.173)
    for(const z of [-.43,.43]){
      rig.cyl(steel,.386*s,2.126,z,.018,1.136)
      rig.cyl(ink,.386*s,2.451,z,.039,.41)
      rig.ring(amber,.386*s,1.58,z,.081,.017,0,pi/2)
    }
    rig.cyl(steel,s*.61,2.03,-.693,.05,1.396)
    rig.b(0x676f75,0,s*.255+1.198,-.519,1.419,.052,.046)
  }
  table.b(0x849598,0,.99,0,1.511,.112,1.142,.032)
  table.b(0xbfcacc,0,1.048,0,1.491,.026,1.131,.012)
  table.b(blue,0,.856,0,1.456,.167,1.063)
  table.sign('stripes',0,.878,.533,1.441,.087)
  table.mesh(scene,sites.table.x,0,sites.table.z)
  rig.b(blue,0,2.873,-.514,1.643,.184,.214)
  rig.b(amber,0,2.816,.58,1.623,.168,.171)
  rig.sign('stripes',0,2.823,.669,1.573,.112)
  rig.b(0xb0b6ba,0,2.473,.544,.931,.39,.194,.018)
  rig.b(ink,.158,2.468,.659,.483,.227,.053,.017)
  rig.sign('label4',-.23,2.481,.647,.306,.091)
  rig.cyl(black,.733,2.973,.554,.054,.177)
  rig.cyl(orange,.733,3.157,.554,.081,.208)
  rig.mesh(scene,sites.rig.x,0,sites.rig.z)
  for(const site of [sites.rig,sites.table])contacts(scene).add(true,site.x,site.z,2.58,2.16)
  const ctx=canvas(256,96), digits=texture(ctx)
  const meter=new T.Mesh(new T.PlaneGeometry(.433,.168),new T.MeshBasicMaterial({map:digits}))
  meter.position.set(sites.rig.x+.159,2.467,sites.rig.z+.69)
  scene.add(meter)
  let last=-1
  return (n:number)=>{
    if(n===last)return
    last=n; ctx.fillStyle='#141d1d';ctx.fillRect(0,0,256,96)
    ctx.fillStyle='#65ffac';ctx.font='bold 96px monospace'
    ctx.textAlign='right';ctx.fillText(String(n*25).padStart(3,'0'),232,81)
    digits.needsUpdate=true
  }
}

function shelf(scene:T.Scene) {
  const t=new Kit()
  for(const s of sides){
    for(const v of sides){
      t.b(blue,1.31*s,1.18,.522*v,.072,2.36,.082)
      t.b(ink,1.31*s,.118,.522*v,.094,.226,.114)
    }
    for(const y of [.15,.845,1.574,2.274])t.b(amber,0,y,.524*s,2.603,.122,.076)
  }
  t.b(0x556375,0,1.202,-.556,2.577,2.221,.042)
  for(const [i,y] of [.15,.845,1.574].entries()){
    t.b(0x99a3a6,0,y,0,2.601,.112,1.04)
    t.sign('label'+i,0,y,.566,.425,.106)
  }
  t.mesh(scene,sites.supplies.x,0,sites.supplies.z)
  contacts(scene).add(true,sites.supplies.x,sites.supplies.z,4.51,2.33)
  const cabinet=new Kit()
  cabinet.b(blue,0,.44,0,2.912,.877,1.148,.026)
  cabinet.b(0x99a9b2,0,.976,0,3,.171,1.226,.024)
  cabinet.b(0x344859,0,1.786,-.536,2.891,1.45,.086)
  for(let i=-1;i<=1;i++){
    for(let j=0;j<4;j++){
      cabinet.b(0x256487,i*.942,.187+j*.19,.586,.886,.167,.041)
      cabinet.b(ink,i*.942,.202+j*.19,.614,.516,.039,.033)
    }
    for(let j=0;j<4;j++){
      const x=i*.927-.274+.202*j
      cabinet.b(steel,x,1.671,-.445,.021,.573,.033)
      cabinet.b(j%2?ink:orange,x,1.614,-.394,.062,.19,.092,.019)
      cabinet.ring(steel,x,1.97,-.437,.053,.014)
    }
  }
  cabinet.sign('label3',0,2.286,-.485,1.412,.252)
  cabinet.b(ink,.69,1.223,0,.799,.319,.482,.03)
  cabinet.b(orange,.69,1.393,0,.788,.043,.482)
  cabinet.b(ink,.69,1.472,0,.263,.128,.063,.014)
  const b=cabinet.mesh(scene,sites.service.x,0,sites.service.z)
  b.rotation.y=-pi/2
  contacts(scene).add(true,sites.service.x,sites.service.z,2.18,4.813)
  const stocks:T.Mesh[]=[]
  for(let i=0;i<3;i++){
    const s=new Kit()
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.414
      if(i===0){
        for(let h=0;h<4;h++)s.b(0xdedace,x,.278+h*.117,.029,.396,.106,.734,.019)
        s.b(blue,x,.439,.029,.058,.451,.758)
      } else if(i===1){
        s.cyl(0xbacfd5,x,1.103,.019,.179,.771,0,pi/2)
        s.cyl(ink,x,1.103,.413,.068,.01,0,pi/2)
      } else {
        s.cyl(0x8f744a,x,1.791,.076,.18,.289)
        s.cyl(0xe1bc80,x,1.819,.076,.139,.369)
      }
    }
    stocks.push(s.mesh(scene,sites.supplies.x,0,sites.supplies.z))
  }
  return (g:Game)=>{
    stocks.forEach((m,i)=>{m.visible=[g.supplies.bags,g.supplies.liners,g.supplies.cords][i]>0})
  }
}
export function production(scene:T.Scene) {
  const meter=station(scene),supply=shelf(scene)
  const cutter=new Kit()
  cutter.b(amber,0,0,0,.19,.044,.051,.011)
  cutter.b(black,0,.022,0,.107,.012,.032)
  cutter.b(ink,-.063,.029,0,.043,.018,.021)
  const knife=cutter.mesh(scene)
  const edge=new Kit()
  edge.b(steel,.118,.002,0,.073,.005,.031)
  const blade=edge.mesh(knife)
  const bag=sack()
  scene.add(bag)
  const cut=new Kit()
  cut.b(ink,.196,.079,0,.042,.016,.231,.008)
  const slit=cut.mesh(bag)
  const count=470, pos=new Float32Array(count*3)
  const points=new T.BufferGeometry()
  const attr=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
  points.setAttribute('position',attr)
  const stream=new T.Points(points,new T.PointsMaterial({color:0xfff4d5,size:.021}))
  stream.frustumCulled=false
  scene.add(stream)
  let slice=0
  return (g:Game,dt:number)=>{
    meter(g.filled);supply(g)
    const pouring=g.table==='pouring', p=g.pour
    if(g.table==='cut')slice=Math.min(1,slice+dt*4.8)
    else slice=0
    const cutting=slice>0&&slice<1
    knife.position.set(cutting?7.18:6.664,cutting?1.267:1.093,cutting?-6.153+slice*.316:-5.603)
    knife.rotation.y=cutting?-pi/2:.352
    // The first-person arm rig owns the knife while the nearby worker cuts.
    knife.visible=!Object.values(g.workers).some(w=>w.active && Math.hypot(w.x-7,w.z+6)<3 && g.table==='cut')
    blade.visible=!!g.blade
    bag.visible=g.table!=='empty';slit.visible=g.table==='cut'||pouring
    slit.scale.z=pouring?1:Math.max(.001,slice)
    const raise=T.MathUtils.smoothstep(p,0,.34)
    bag.position.set(7+raise*1.823,1.156+raise*1.047+Math.sin(raise*pi)*.378,-6)
    bag.rotation.z=-raise*1.189
    bag.scale.y=1-p*.794
    stream.visible=pouring&&p>.273
    if(!stream.visible)return
    const top=bag.position.y-.221, bottom=.293+g.filled*.026
    for(let i=0;i<count;i++){
      const progress=((i*.61803+p*2.88)%1)
      const spread=.031+progress*.055
      pos[i*3]=bag.position.x+.084+.127*progress+Math.cos(12.25*i)*spread
      pos[i*3+1]=top-(top-bottom)*progress*progress
      if(progress>(p-.273)*4||progress<(p-.893)*8)pos[i*3+1]=-1
      pos[i*3+2]=-6+Math.sin(9.71*i)*spread
    }
    attr.needsUpdate=true
  }
}
