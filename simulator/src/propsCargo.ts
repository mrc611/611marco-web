import * as T from 'three'
import { Kit, pi, canvas, texture, brand, word, sides, contacts, blue } from './propsKit'
import {sites, slot, forkOffset, type Game} from './model'

// The mesh pinches at the sewn edges. The textile print follows the displacement.
function sackGeometry(low:boolean) {
  const g = low ? new T.BoxGeometry(2,2,2,3,2,2) : new T.BoxGeometry(2,2,2,8,4,6)
  const p=g.getAttribute('position'), uv=g.getAttribute('uv')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    const fold=Math.sin(11*x+2*z)*.028+Math.cos(22*z+3*x)*.019
    p.setXYZ(i,
      .304*x*(1-.106*y*y-.051*z*z),
      .092*y*(1.03-.32*x**4-.48*z**4+fold)+.006*x*z,
      .195*z*(1-.158*y*y-.041*x*x+fold*.4))
    if(i<2*(low?3:7)*(low?3:5)||i>=p.count-2*(low?4:9)*(low?3:5)) {
      uv.setY(i,.19+uv.getY(i)*.075)
    }
  }
  g.computeVertexNormals()
  return g
}
const cloth = canvas(512,320)
cloth.fillStyle='#f0ecdd';cloth.fillRect(0,0,512,320)
cloth.fillStyle='#16526d';cloth.fillRect(0,10,512,44);cloth.fillRect(0,264,512,44)
cloth.save();cloth.translate(64,102);cloth.scale(.79,.72);brand(cloth,0,'#18374f','#e74f23');cloth.restore()
word(cloth,'КОАГУЛЯНТ    /    25 кг',60,226,39,'#173850',400)
for(let i=0;i<512;i+=3){
  cloth.fillStyle='rgba(65,50,27,.06)';cloth.fillRect(i,0,1,320);cloth.fillRect(0,i,512,1)
}
for(const y of [7,313]) {
  cloth.setLineDash([5,3])
  cloth.strokeStyle='rgba(80,66,45,.69)'
  cloth.beginPath();cloth.moveTo(0,y);cloth.lineTo(512,y);cloth.stroke()
}
const sackMaterial=new T.MeshStandardMaterial({map:texture(cloth),roughness:.91})
const high=sackGeometry(false),low=sackGeometry(true)
export function sack(){
  const m=new T.Mesh(high,sackMaterial)
  m.castShadow=m.receiveShadow=true
  return m
}
function wood() {
  const b=new Kit()
  for(let x=-1;x<=1;x++){
    const at=x*.522
    b.b(0x916034,at,.019,0,.158,.029,1.02)
    for(let j=-1;j<=1;j++)b.b(0xa07143,at,.077,.419*j,.143,.095,.15)
  }
  for(let i=-1;i<=1;i++) b.b(0xd2a76f,0,.13,i*.419,1.199,.021,.15)
  for(let i=-3;i<=3;i++){
    b.b([0xbb8e55,0xd8b077,0xc3995e][(i+3)%3],i*.177,.151,0,.141,.026,1.012)
    for(const s of sides) b.b(0x504633,i*.177,.166,s*.415,.009,.003,.01)
  }
  return b
}
const cube=new T.Object3D()
function place(m:T.InstancedMesh,i:number,x:number,y:number,z:number,angle=0,sz=1){
  cube.position.set(x,y,z);cube.rotation.y=angle;cube.scale.set(1,1,sz)
  cube.updateMatrix()
  m.setMatrixAt(i,cube.matrix)
}

function stack(parent:T.Object3D,truck=false) {
  const m=new T.InstancedMesh(high,sackMaterial,39)
  m.castShadow=!truck;m.receiveShadow=true
  for(let i=0;i<39;i++){
    const row=Math.floor(i/5),a=i%5, back=a<3
    let x=back?(a-1)*.395:(a-3.5)*.589, z=back?-.192:.301
    if(row===7){x=(a%2-.5)*.589;z=a<2?-.23:.23}
    const yaw=(back&&row!==7?pi/2:0)+(row%2)*pi+Math.sin(i*12.41)*.049
    place(m,i,x+Math.sin(i*4.15)*.011,.25+row*.155+Math.cos(i*7.541)*.005,row%2?-z:z,yaw)
    m.setColorAt(i,new T.Color().setScalar(.75+.11*Math.cos(i*82.2)))
  }
  m.computeBoundingSphere()
  parent.add(m)
  return (count:number,near:boolean)=>{
    m.visible=count>0
    m.geometry=near?high:low
    m.count=count
  }
}

export function rawCargo(scene:T.Scene,camera:T.Camera) {
  const plank=wood().mesh()
  const ground=contacts(scene)
  const pallets=Array.from({length:5},()=>{
    const p=plank.clone()
    scene.add(p)
    const set=stack(p)
    const shadow=ground.add(false,0,0,2.1,1.81)
    return {p,set,shadow}
  })
  // Only render exposed rows in the truck. Each missing sack uncovers the next.
  const rows=Array.from({length:6},()=>{
    const row=new T.Group()
    row.scale.set(.986,1.48,.87)
    scene.add(row)
    return {row,set:stack(row,true)}
  })
  let lastStock=0, feed=0
  return (g:Game,dt:number)=>{
    pallets.forEach(({p,set,shadow},i)=>{
      const pallet=g.pallets[i]
      p.visible=!!pallet
      if(!pallet){ground.set(shadow,false,0,0,2.1,1.81,0,.015);return}
      p.position.set(pallet.x,pallet.y,pallet.z)
      p.rotation.y=pallet.place==='fork'?g.fork.yaw:0
      ground.set(shadow,true,pallet.x,pallet.z,2.1,1.81,p.rotation.y,.015)
      set(pallet.count,p.position.distanceToSquared(camera.position)<110)
    })
    const first=Math.max(0,Math.floor((780-g.stock)/78)*2)
    if(lastStock>g.stock && (780-g.stock)%78===0)feed=.867
    lastStock=g.stock
    feed=Math.max(0,feed-dt*1.4)
    rows.forEach(({row,set},i)=>{
      const idx=first+i, count=T.MathUtils.clamp(g.stock-(19-idx)*39,0,39)
      row.visible=g.open&&idx<20&&count>0
      if(!row.visible)return
      const depth=Math.floor(i/2)
      row.position.set(sites.truck.x+(i%2-.5)*1.2,.912,sites.truck.z-.647-depth*.867-feed)
      set(count,row.position.distanceToSquared(camera.position)<55&&i<2)
    })
  }
}

const clothWhite=0xe5e3d7
function filledBag() {
  const k=wood()
  k.b(clothWhite,0,.761,0,1.065,1.202,.973,.132)
  for(const s of sides){
    for(const t of sides){
      k.b(blue,.377*s,.815,.482*t,.055,1.059,.014)
      k.ring(blue,.377*s,1.395,.319*t,.173,.026,0,pi/2)
    }
    k.sign('fibc',0,.926,s*.489,.51,.244,s<0?pi:0)
    k.sign('freight',-.213*s,.553,s*.489,.204,.155,s<0?pi:0)
  }
  k.add(new T.CylinderGeometry(.107,.429,.212,16),clothWhite,0,1.393,0)
  k.cyl(0xf6f6ee,0,1.562,0,.118,.163)
  k.ring(blue,0,1.52,0,.118,.021,pi/2)
  return k
}
export function finishedCargo(scene:T.Scene) {
  const complete=filledBag().instances(scene,21)
  let stored=-1
  const pallet=wood().mesh(scene,sites.rig.x,0,sites.rig.z)
  contacts(scene).add(true,sites.rig.x,sites.rig.z,2.12,1.813)
  const shell=new Kit()
  for(const s of sides){
    shell.b(clothWhite,0,.769,s*.471,1.024,1.211,.048,.019)
    shell.b(clothWhite,s*.49,.769,0,.048,1.211,.916,.019)
    for(const t of sides){
      shell.b(blue,.379*s,.765,.497*t,.05,1.211,.009)
      shell.ring(blue,.379*s,1.473,.427*t,.112,.022)
    }
    shell.sign('fibc',0,.91,s*.499,.51,.244,s<0?pi:0)
  }
  const bag=shell.mesh(pallet)
  const powder=new Kit()
  powder.b(0xdacfb1,0,0,0,.957,.054,.924,.025)
  powder.add(new T.ConeGeometry(.463,.124,14),0xe1ddce,0,.065,0)
  const heap=powder.mesh(pallet)
  const inner=new Kit()
  for(const s of sides){
    inner.b(0xe2f3f4,0,1.309,s*.448,.913,.279,.022,.008)
    inner.b(0xd7e6ed,s*.445,1.309,0,.014,.279,.912,.006)
  }
  const liner=inner.mesh(pallet)
  const neck=new Kit()
  neck.add(new T.CylinderGeometry(.108,.626,.161,12),0xe8e8de,0,1.401,0)
  neck.cyl(0xe7f1ed,0,1.555,0,.123,.167)
  const collar=neck.mesh(pallet)
  const cord=new Kit()
  cord.ring(blue,0,1.51,0,.118,.018,pi/2)
  const tie=cord.mesh(pallet)
  return (g:Game)=>{
    const trans=g.stage==='transit',final=g.stage==='ready'||trans
    const f=g.fork
    pallet.visible=!final
    bag.visible=g.stage!=='empty'
    bag.scale.x=bag.scale.z=g.stage==='hung'?.55:.94+.06*g.filled/39
    heap.visible=g.filled>0||g.table==='pouring'
    heap.position.y=.194+1.045*Math.min(1,(g.filled+(g.table==='pouring'?g.pour:0))/39)
    liner.visible=g.stage==='lined'||g.stage==='full'
    collar.visible=['gathered','closed','tied'].includes(g.stage)
    collar.scale.x=collar.scale.z=g.stage==='gathered'?.67:1
    tie.visible=g.stage==='tied'
    const count=g.stored.length+Number(final)
    if(stored!==g.stored.length) {
      stored=g.stored.length
      for(let i=0;i<stored;i++) {
        const {x,z}=slot(i)
        place(complete,i,x,0,z)
      }
      complete.instanceMatrix.needsUpdate=true
      complete.boundingSphere=null
    }
    if(count!==complete.count)complete.boundingSphere=null
    complete.count=count
    if(final){
      const x=trans?f.x-forkOffset*Math.sin(f.yaw):sites.rig.x
      const z=trans?f.z-forkOffset*Math.cos(f.yaw):sites.rig.z
      place(complete,g.stored.length,x,trans?f.lift:0,z,trans?f.yaw:0)
      complete.instanceMatrix.needsUpdate=true
      complete.boundingSphere=null
    }
  }
}
