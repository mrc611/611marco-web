import {character} from './worker'
import {fpsHands,carryingHands} from './fpsHands'
import {walkHeight} from './city3d'
import {debris} from './debris'
import * as T from 'three'
import type { Game,Held } from './model'
import {buildLift,buildTruck} from './propsVehicles'
import {rawCargo,finishedCargo,sack} from './propsCargo'
import {production} from './propsLine'
import {Kit,contact,pi,ink,amber,orange,steel,blue,sides} from './propsKit'

function inHands(parent:T.Object3D,fpv:boolean){
  const hands=new T.Group()
  parent.add(hands)
  const carrier=new Kit(),bag=new Kit(),liner=new Kit(),cord=new Kit()
  for(const s of sides) {
    carrier.b(ink,.292*s,-.144,.19,.094,.089,.443,.029,.489,s*.104)
    carrier.b(orange,.276*s,-.094,.093,.103,.096,.086,.021,.441)
    carrier.b(0x394449,.304*s,-.022,.061,.096,.115,.167,.036)
    carrier.b(0x303537,.267*s,.036,.086,.045,.046,.116,.017)
    for(let i=0;i<4;i++)carrier.b(0x32393e,.304*s,.039,-.026+i*.03,.057,.042,.028,.012)
    bag.b(0xdfe3d7,0,.057*s,0,.565,.104,.348,.037)
    bag.b(blue,.174*s,0,0,.052,.236,.361,.012)
    cord.ring(blue,.13*s,-.032,0,.112,.035,pi/2)
  }
  liner.cyl(0xb5ced9,0,0,0,.103,.58,pi/2)
  liner.cyl(ink,0,0,0,.038,.592,pi/2)
  // Other players already have animated sleeves and gloves on their arm rig.
  if(fpv)hands.add(carryingHands())
  const item={sack:sack(),bag:bag.mesh(),liner:liner.mesh(),cord:cord.mesh()}
  hands.add(...Object.values(item))
  if(!fpv) hands.rotation.y=pi
  return (held:Held,time:number,walking:boolean)=>{
    hands.visible=!!held
    if(!held)return
    for(const [kind,m] of Object.entries(item))m.visible=held===kind
    const height=fpv?-.262:1.132
    hands.position.set(0,height+Math.cos(time*(walking?9:3))*(walking?.012:.004),fpv?-.617:-.39)
    if(fpv)hands.scale.setScalar(Math.min(1,Math.max(.57,cameraAspect(parent)*1.12)))
    hands.rotation.x=fpv?.165:0
    item.sack.scale.set(1,.91+Math.sin(time*7)*.032,.97)
  }
}
function cameraAspect(parent:T.Object3D) {
  return parent instanceof T.PerspectiveCamera ? parent.aspect : 1
}
function avatar(scene:T.Scene,camera:T.Camera,local:boolean) {
  const body=character(scene,local)
  const group=new T.Group()
  scene.add(group)
  const carry=inHands(group,false)
  return (g:Game,id:string)=>{
    const w=g.workers[local?id:id==='p1'?'p2':'p1']
    body(w,!local||w.driving&&camera.position.y>2.58,g.elapsed)
    group.visible=w.active&&!local&&!!w.held&&!w.fall
    if(!group.visible)return
    group.position.set(w.x,walkHeight(w.x,w.z),w.z)
    group.rotation.y=w.yaw
    carry(w.held,g.elapsed,Math.hypot(w.vx||0,w.vz||0)>.1)
  }
}

export function buildEquipment(scene:T.Scene,camera:T.PerspectiveCamera) {
  const loose=debris(scene)
  const truck=buildTruck(scene),lift=buildLift(scene),raw=rawCargo(scene,camera)
  const bags=finishedCargo(scene),line=production(scene)
  const own=avatar(scene,camera,true),peer=avatar(scene,camera,false)
  const pov=inHands(camera,true),prev=new T.Vector3()
  const hands=fpsHands(camera)
  return (g:Game,id:string,dt:number) => {
    loose(g)
    truck(g,dt)
    lift(g,dt)
    raw(g,dt)
    bags(g)
    line(g,dt)
    own(g,id)
    peer(g,id)
    const me=g.workers[id]
    if(!me)return
    const walking=Math.hypot(me.x-prev.x,me.z-prev.z)>.0001
    prev.set(me.x,0,me.z)
    pov(me.held,g.elapsed,walking)
    hands(g,me,dt)
  }
}
