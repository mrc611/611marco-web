import * as T from 'three'
import {Kit,ink,pi,sides,contacts} from './propsKit'
import {sack} from './propsCargo'
import type {Game} from './model'
export function debris(scene:T.Scene){
  const drum=new Kit(), box=new Kit()
  drum.cyl(0x294861,0,0,0,.282,.88,0,0,28)
  for(const h of [-.44,-.17,.17,.44])drum.ring(0x424445,0,h,0,.282,.012,pi/2)
  drum.cyl(0x927a56,.14,.443,0,.046,.014)
  drum.cyl(ink,.14,.451,0,.028,.009)
  drum.cyl(0xe8b438,0,.03,0,.283,.074,0,0,28)
  box.b(0x94653f,0,0,0,.58,.45,.46,.009)
  for(const s of sides){
    box.b(0xc7945b,0,.224*s,0,.578,.004,.068)
    box.b(0xc7945b,.29*s,0,0,.003,.449,.068)
    for(let i=0;i<2;i++)box.b(0x553c2d,.19*(2*i-1),0,.23*s,.018,.45,.003)
    box.sign('freight',.04,.04,.232*s,.18,.103,s<0?pi:0)
  }
  const drums=drum.instances(scene,6),boxes=box.instances(scene,7),mesh=sack()
  const bags=new T.InstancedMesh(mesh.geometry,mesh.material,50)
  bags.castShadow=bags.receiveShadow=true;scene.add(bags)
  // Every loose prop's contact shadow is one instance of a shared batch quad.
  const shadows=contacts(scene)
  const slots=Array.from({length:53},()=>shadows.add(false,0,0,1.2,1.11))
  const dummy=new T.Object3D()
  return (g:Game)=>{
    drums.count=boxes.count=bags.count=0
    let i=0
    for(const p of g.loose||[]){
      const m=p.kind==='drum'?drums:p.kind==='sack'?bags:boxes
      dummy.position.set(p.x,p.y,p.z);dummy.quaternion.fromArray(p.q)
      dummy.updateMatrix()
      m.setMatrixAt(m.count++,dummy.matrix)
      if(i<slots.length)shadows.set(slots[i++],p.y<.56,p.x,p.z,1.2,1.11,0,.011)
    }
    for(;i<slots.length;i++)shadows.set(slots[i],false,0,0,1.2,1.11,0,.011)
    for(const m of [drums,boxes,bags]){m.instanceMatrix.needsUpdate=true;m.boundingSphere=null}
  }
}
