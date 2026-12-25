import * as T from 'three'
import { Kit, pi, steel, ink, black, amber, orange, contacts, sides } from './propsKit'
import {sites, type Game} from './model'

const tyre=0x191a1f, red=0xdd2309, ivory=0xf1f1db
function wheel(r:number,width:number,tractor=false) {
  const k=new Kit()
  k.cyl(tyre,0,0,0,r*.96,width,pi/2,0,32)
  for(const s of sides) {
    const side=s*width*.5
    k.ring(ink,side*.83,0,0,r*.8,r*.15,0,pi/2)
    k.cyl(tractor?steel:0x48505a,side,0,0,r*.55,.05,pi/2,0,20)
    k.ring(tractor?0x818991:ink,side+s*.023,0,0,r*.44,.018,0,pi/2)
    k.cyl(tractor?ink:amber,side+s*.04,0,0,r*.23,.07,pi/2)
    for(let i=0;i<8;i++){
      const a=i*pi/4
      k.cyl(tractor?0x4c5056:steel,side+s*.031,r*.32*Math.cos(a),r*.32*Math.sin(a),.013,.016,pi/2,0,6)
    }
  }
  for(let i=0;i<28;i++){
    const a=i*pi*2/28
    k.b(0x21232a,0,r*.961*Math.cos(a),r*.961*Math.sin(a),width*.99,.024,r*.135,0,a)
  }
  return k.mesh()
}

export function buildTruck(scene:T.Scene) {
  const {x,z}=sites.truck
  const k=new Kit()
  const paint=0xee4d11, trim=0xb93409, wall=0x73797d
  k.b(ink,0,.875,-4.52,2.38,.27,8.93)
  k.b(0x8d7660,0,1.044,-4.52,2.49,.08,9)
  for(let i=0;i<52;i++)k.cyl(0x8a9599,0,1.115,-.203-i*.166,.049,2.401,pi/2,0,8)
  k.b(wall,0,2.37,-9.01,2.5,2.71,.1)
  k.b(0x5c6166,0,3.71,-4.5,2.51,.12,9)
  k.b(trim,0,3.775,-4.52,2.61,.04,9.04)
  k.b(0xb8bebe,0,.39,.06,2.51,.135,.12,.015)
  k.b(ink,0,.75,.023,2.44,.286,.13,.019)
  k.sign('plate',0,.72,.1,.58,.136)
  for(let i=0;i<23;i++){
    k.b(0x48494c,0,3.63,-.3-i*.387,2.54,.053,.061)
    k.b(0x373941,0,.73,-.37-i*.36,2.42,.15,.076)
  }
  const axle=wheel(.506,.34,true)
  for(const s of sides) {
    k.b(wall,s*1.25,2.364,-4.55,.059,2.664,8.91)
    k.b(paint,s*1.278,2.373,-4.55,.03,2.61,8.91)
    for(let n=0;n<37;n++){
      const at=-.258-.236*n
      k.b(0xef5319,s*1.308,2.397,at,.094,2.43,.127,.022)
      k.b(0x65696c,s*1.216,2.393,at,.026,2.43,.113)
    }
    for(const y of [1.07,3.70]) k.b(trim,s*1.309,y,-4.52,.136,.162,9,.012)
    for(const zz of [-.047,-8.98])k.b(paint,s*1.302,2.4,zz,.13,2.7,.149,.01)
    k.sign('brand',s*1.36,2.59,-4.37,3.04,1.064,s*pi/2)
    for(let n=0;n<17;n++) k.b(n%2?ivory:red,s*1.25,.964,-.497-n*.5,.019,.039,.485)
    for(const zz of [-1.06,-2.136,-3.212,-8.194,-10.94]){
      const w=axle.clone()
      w.position.set(x+s*1.033,.511,z+zz)
      scene.add(w)
    }
    k.b(black,s*1.055,.536,-.475,.48,.91,.06)
    k.b(steel,s*.93,.561,-5.394,.1,.6,.144)
    k.b(steel,s*.93,.561,-6.731,.1,.6,.144)
    for(const y of [.403,.633]) k.b(steel,s*1.16,y,-5.489,.08,.115,3.38,.012)
    k.b(ink,s*.76,.51,0,.113,.48,.102)
    k.b(red,s*1.03,.396,.127,.336,.074,.01)
    k.b(black,s*.952,.767,.103,.753,.189,.066,.022)
    for(let i=0;i<4;i++){
      k.b([ivory,red,red,amber][i],s*(.703+i*.163),.762,.137,.15,.128,.027,.018)
    }
    k.b(0x23262b,s*1.26,2.38,.025,.153,2.722,.1)
    k.b(trim,s*1.3,2.382,.087,.096,2.72,.083)
    for(const y of [1.1,3.677]) {
      k.b(trim,s*1.301,y,.093,.15,.151,.116,.008)
      k.b(black,s*1.301,y,.153,.085,.049,.009,.004)
      k.b(0xffc452,s*1.149,y,.111,.124,.044,.014)
    }
  }
  k.b(0x211f20,0,1.032,0,2.62,.099,.138)
  k.b(paint,0,3.704,.044,2.56,.124,.122)
  k.b(paint,0,1.097,.043,2.56,.12,.12)
  for(let i=0;i<8;i++) k.b(i%2?0xeef8ee:red,-1.06+.302*i,.966,.08,.299,.044,.018)
  // Tractor, visible from the side of the trailer.
  k.b(ink,0,.83,-10.26,2.4,.34,2.73)
  k.b(ivory,0,1.295,-10.51,2.5,.892,2.346,.133)
  k.b(0x182f39,0,2.167,-10.51,2.426,.944,2.206,.119)
  k.b(ivory,0,2.802,-10.51,2.503,.45,2.361,.153)
  k.b(ivory,0,3.261,-10.224,2.406,.752,1.67,.189)
  k.b(ink,0,1.18,-11.694,1.632,.93,.066)
  for(const s of sides){
    k.b(ivory,s*1.184,2.17,-10.046,.116,1.03,1.212,.04)
    k.b(ivory,s*1.166,2.19,-11.5,.088,1.042,.104)
    k.b(ink,s*1.361,2.28,-11.62,.162,.398,.159,.038)
    k.b(steel,s*1.286,2.44,-11.642,.151,.025,.023)
  }
  k.mesh(scene,x,0,z)
  const ground=contacts(scene)
  ground.add(true,x,z-4.62,4.7,15)
  ground.add(true,x,z-1.41,4,4.43)
  const doors=sides.map(s=>{
    const d=new Kit(), cx=-s*.618
    d.b(0x242425,cx,2.396,.004,1.226,2.532,.078)
    d.b(paint,cx,2.39,.039,1.198,2.497,.071,.013)
    d.b(wall,cx,2.395,-.04,1.145,2.419,.04)
    for(let i=0;i<5;i++){
      d.b(0xe9490f,cx,1.444+i*.466,.077,1.114,.322,.059,.026)
      d.b(0x83898c,cx,1.44+i*.466,-.071,1.098,.291,.055,.026)
    }
    for(const yy of [1.371,2.013,2.788,3.433]){
      d.b(0x737d82,-s*.102,yy,.119,.306,.083,.033,.012)
      d.b(0x737d82,s*.095,yy,.153,.202,.082,.081,.009)
      d.cyl(steel,s*.176,yy,.192,.046,.169)
      for(const u of [.094,.183]) d.cyl(ink,-s*u,yy,.142,.013,.014,0,pi/2,6)
    }
    for(const u of [.307,.919]){
      const px=-s*u
      d.cyl(0xb0bec1,px,2.39,.142,.027,2.65)
      for(const y of [1.235,1.897,2.865,3.535]){
        d.b(0x7d878b,px,y,.128,.137,.082,.04,.01)
        d.cyl(steel,px,y,.14,.04,.09)
        d.cyl(ink,px+s*.055,y,.156,.012,.015,0,pi/2,6)
      }
      for(const y of [1.111,3.688]) d.b(0xa2abad,px,y,.146,.103,.097,.084,.015)
      d.b(0x818b90,px+s*.115,1.683,.179,.268,.042,.056,.01)
      d.b(0x3c4548,px+s*.135,1.682,.181,.06,.164,.076,.012)
      d.b(0xc0c3bf,px+s*.135,1.695,.226,.08,.07,.022,.008)
    }
    if(s<0){
      d.sign('brand',cx,2.833,.109,.557,.22)
      d.sign('warning',cx,2.382,.109,.462,.182)
      d.sign('freight',cx,1.461,.109,.425,.215)
    } else {
      d.sign('code',cx,3.297,.11,.547,.268)
      d.sign('weight',cx,2.382,.11,.515,.24)
      d.sign('stripes',cx,1.421,.115,.484,.125)
    }
    const panel=d.mesh(scene,x+s*1.408,0,z+.237)
    panel.geometry.translate(-s*.176,0,-.192)
    return panel
  })
  let open=0
  return (g:Game,dt:number)=>{
    open=g.doors??Number(g.open)
    doors.forEach((d,i)=>{d.rotation.y=sides[i]*4.701*open})
  }
}

export function buildLift(scene:T.Scene) {
  const body=new Kit(), carriage=new Kit(), front=1.125
  body.b(ink,0,.51,0,1.134,.472,1.896,.079)
  body.b(amber,0,.641,.597,1.24,.79,1.081,.126)
  body.b(ink,0,.701,.274,1.127,.361,.841,.056)
  body.b(amber,0,.574,-.594,1.253,.332,.624,.062)
  body.b(amber,0,.246,0,1.25,.181,.722,.037)
  body.b(black,0,.898,.224,.558,.148,.461,.049)
  body.b(ink,0,1.115,.456,.551,.574,.137,.065,-.11)
  body.b(ink,0,2.294,.624,1.236,.103,.361,.023)
  body.b(ink,0,2.294,-.582,1.236,.103,.186,.023)
  body.b(ink,0,.423,-1.018,1.24,.143,.136)
  body.b(black,0,1.106,-.543,.916,.248,.28,.052)
  body.b(0x41535c,0,1.207,-.416,.474,.13,.056,.015,-.51)
  body.b(0x80dbb2,0,1.207,-.38,.244,.054,.011,.001,-.51)
  body.cyl(ink,-.098,1.182,-.355,.046,.446,0,.542)
  body.ring(black,-.098,1.344,-.249,.18,.018,pi/2-.451)
  body.cyl(ink,-.098,1.344,-.249,.062,.08,0,-.451)
  body.b(ink,-.098,1.344,-.249,.355,.024,.038,.01)
  body.b(ink,-.098,1.302,-.167,.042,.026,.187,.009,.451)
  for(let i=0;i<3;i++){
    body.cyl(ink,.197+i*.067,1.17,-.254,.012,.422,0,.247)
    body.cyl(i===0?orange:ink,.197+i*.067,1.389,-.216,.028,.065,0,.247)
  }
  body.sign('brand',0,.754,1.14,.743,.26)
  body.sign('stripes',0,.532,1.14,.86,.077)
  body.cyl(ink,.434,2.39,.593,.089,.114)
  body.cyl(0xff6104,.434,2.492,.593,.071,.112)
  for(let i=0;i<7;i++)body.b(ink,(i-3)*.15,2.302,0,.037,.064,1.253)
  for(const s of sides){
    body.b(ink,s*.568,1.491,.631,.089,1.56,.099,.013)
    body.b(ink,s*.568,1.491,-.596,.076,1.56,.083,.013,.057)
    body.b(ink,s*.568,2.306,.082,.086,.1,1.345,.018)
    body.b(ink,s*.543,2.207,-.486,.173,.13,.112,.014)
    body.b(ivory,s*.543,2.207,-.55,.129,.09,.02)
    body.b(ink,s*.631,.298,0,.114,.046,.578)
    for(let i=0;i<4;i++) body.b(ink,s*.621,.781+i*.054,.794,.021,.023,.382,.003)
    body.sign('fork',s*.625,.825,.276,.431,.182,s*pi/2)
    body.b(ink,s*.531,.88,1.084,.111,.128,.087,.018)
    body.b(red,s*.531,.88,1.13,.082,.082,.033,.009)
    body.b(ink,s*.459,1.248,-.929,.098,2.27,.151,.009)
    body.b(0x536166,s*.448,1.252,-1.025,.08,2.225,.072)
    body.cyl(0x859599,s*.384,1.207,-.908,.032,2.135)
    body.cyl(ink,s*.384,.625,-.914,.047,1.032)
    carriage.b(black,s*.315,.376,-front,.114,.66,.069)
    carriage.b(0x444a4e,s*.315,.068,-front-.53,.114,.047,1.084,.011)
    carriage.b(ink,s*.438,.645,-1.097,.039,1.08,.045)
    carriage.b(ink,s*.27,.899,-1.097,.026,.514,.03)
  }
  body.b(ink,0,2.342,-.926,1.038,.1,.184)
  for(const y of [.223,.564,1.169]) carriage.b(ink,0,y,-1.098,1.054,.079,.061)
  const group=new T.Group()
  scene.add(group)
  body.mesh(group)
  const load=carriage.mesh(group)
  const ground=contacts(scene),shadow=ground.add(false,0,0,2.31,3.107)
  const wheels:T.Mesh[]=[]
  for(const z of [-.641,.686]){
    const w=wheel(z<0?.343:.296,.231)
    for(const s of sides){
      const ww=w.clone()
      ww.position.set(s*.581,z<0?.343:.296,z)
      group.add(ww)
      wheels.push(ww)
    }
  }
  let prev=0
  return (g:Game,dt:number)=>{
    const f=g.fork
    group.position.set(f.x,0,f.z)
    group.rotation.y=f.yaw
    ground.set(shadow,true,f.x,f.z,2.31,3.107,f.yaw)
    load.position.y=f.lift
    for(const w of wheels){
      w.rotation.order='YXZ'
      w.rotation.x-=dt*f.speed/w.position.y
      if(w.position.z>0) w.rotation.y=T.MathUtils.damp(w.rotation.y,T.MathUtils.clamp((f.yaw-prev)/Math.max(dt,.01)*-.42,-.56,.56),7,dt)
    }
    prev=f.yaw
  }
}
