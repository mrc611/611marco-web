import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {Game, Worker} from './model'

function clothTexture() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  const image=ctx.createImageData(128,128)
  let seed=97
  for(let i=0;i<image.data.length;i+=4){
    seed=(seed*1664525+1013904223)>>>0
    const grain=155+(seed%70)
    image.data[i]=image.data[i+1]=image.data[i+2]=grain
    image.data[i+3]=255
  }
  ctx.putImageData(image,0,0)
  ctx.strokeStyle='#85857b';ctx.lineWidth=.4
  for(let i=0;i<128;i+=3){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,128);ctx.stroke()}
  const texture=new T.CanvasTexture(canvas)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.repeat.set(3,3)
  return texture
}

function utilityKnife() {
  const knife=new T.Group()
  const body=new T.Mesh(new RoundedBoxGeometry(.038,.028,.16,3,.006),new T.MeshStandardMaterial({color:0xd4a43b,roughness:.57,metalness:.22}))
  knife.add(body)
  const grip=new T.Mesh(new RoundedBoxGeometry(.029,.007,.1,2,.003),new T.MeshStandardMaterial({color:0x252625,roughness:.9}))
  grip.position.y=.016;grip.position.z=.012;knife.add(grip)
  const metal=new T.MeshStandardMaterial({color:0xc4c9ca,roughness:.27,metalness:.92})
  const rail=new T.Mesh(new T.BoxGeometry(.025,.004,.146),metal)
  rail.position.y=.013;knife.add(rail)
  const slider=new T.Mesh(new RoundedBoxGeometry(.019,.012,.028,2,.002),new T.MeshStandardMaterial({color:0x303433,roughness:.6}))
  slider.position.set(0,.024,.015);knife.add(slider)
  for(let i=0;i<9;i++){
    const ridge=new T.Mesh(new T.BoxGeometry(.021,.002,.001),metal)
    ridge.position.set(0,.031,.004+i*.002);knife.add(ridge)
  }
  const shape=new T.Shape()
  shape.moveTo(-.009,0);shape.lineTo(.009,0);shape.lineTo(.009,-.045);shape.lineTo(-.009,-.034);shape.closePath()
  const blade=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.0007,bevelEnabled:false}),metal)
  blade.rotation.x=Math.PI/2;blade.position.set(0,.006,-.073);knife.add(blade)
  for(let i=0;i<3;i++){
    const score=new T.Mesh(new T.BoxGeometry(.018,.0009,.0005),new T.MeshStandardMaterial({color:0x656d6e,metalness:.8,roughness:.35}))
    score.position.set(0,.006,-.087-i*.01);score.rotation.y=-.4;knife.add(score)
  }
  return knife
}

function hand(side:number,texture:T.Texture) {
  const group=new T.Group()
  const fabric=new T.MeshStandardMaterial({color:0xa8a69a,roughness:.92,bumpMap:texture,bumpScale:.0011})
  const rubber=new T.MeshStandardMaterial({color:0x242c2b,roughness:.82,bumpMap:texture,bumpScale:.0006})
  const sleeve=new T.MeshStandardMaterial({color:0x303a3b,roughness:.95,bumpMap:texture,bumpScale:.0014})
  function part(geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number){
    const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);return mesh
  }
  const arm=part(new T.CapsuleGeometry(.043,.28,5,12),sleeve,0,-.065,.14)
  arm.rotation.x=-.7
  const cuff=part(new T.CylinderGeometry(.042,.045,.047,16),rubber,0,.022,.035)
  cuff.rotation.x=Math.PI/2
  const palm=part(new T.SphereGeometry(1,20,14),fabric,0,.018,-.035)
  palm.scale.set(.047,.027,.07)
  const pad=part(new T.SphereGeometry(1,16,12),rubber,0,0,-.041)
  pad.scale.set(.043,.012,.062)
  const fingers:T.Group[]=[]
  for(let i=0;i<4;i++){
    const finger=new T.Group()
    finger.position.set((i-1.5)*.022,.015,-.08)
    const lengths=[.029,.033,.031,.025]
    let parent:T.Group= finger
    for(let joint=0;joint<3;joint++){
      const segment=new T.Group()
      const length=lengths[i]*(joint===0?1:.72)
      const mesh=new T.Mesh(new T.CapsuleGeometry(.0095-joint*.001,length,4,10),joint===0?fabric:rubber)
      mesh.rotation.x=Math.PI/2;mesh.position.z=-length*.5
      segment.add(mesh);segment.rotation.x=side>0?.7:.1
      if(joint>0)segment.position.z=-lengths[i]*(joint===1?1:.72)
      parent.add(segment);parent=segment
    }
    group.add(finger);fingers.push(finger)
  }
  const thumb=part(new T.CapsuleGeometry(.012,.043,4,12),fabric,-side*.05,0,-.025)
  thumb.rotation.set(.75,0,side*.8)
  return {group,fingers}
}

export function fpsHands(camera:T.PerspectiveCamera) {
  const rig=new T.Group()
  camera.add(rig)
  const weave=clothTexture()
  const left=hand(-1,weave),right=hand(1,weave)
  rig.add(left.group,right.group)
  const knife=utilityKnife()
  right.group.add(knife)
  knife.position.set(0,.058,-.09)
  knife.rotation.y=-.22
  let cut=2, previous=''
  return (g:Game,me:Worker,dt:number) => {
    const nearby=Math.hypot(me.x-7,me.z+6)<3 && !me.driving && !me.held
    rig.visible=nearby && g.table!=='empty'
    if(g.table==='cut' && previous!=='cut')cut=0
    previous=g.table
    cut=Math.min(2,cut+dt)
    if(!rig.visible)return
    const motion=Math.min(1,Math.max(0,cut/.85))
    const stroke=motion*motion*(3-2*motion)
    const cutting=cut<.85
    const breath=Math.sin(g.elapsed*1.7)*.002
    rig.position.set(0,breath,-.08)
    rig.scale.setScalar(Math.min(1,Math.max(.7,camera.aspect)))
    left.group.position.set(-.19,cutting?-.18:-.27,cutting?-.64:-.4)
    left.group.rotation.set(-.05, .2, -.2)
    right.group.position.set(cutting?.22-stroke*.32:.27,cutting?-.15-Math.sin(stroke*Math.PI)*.025:-.27,cutting?-.61+stroke*.07:-.41)
    right.group.rotation.set(-.12,cutting?-.15-stroke*.3:.1,-.25)
    left.fingers.forEach((finger,i)=>finger.rotation.x=cutting?-.12:Math.sin(g.elapsed*1.3+i)*.015)
    knife.visible=!!g.blade
  }
}

export function carryingHands() {
  const group=new T.Group(),texture=clothTexture()
  for(const side of [-1,1]){
    const glove=hand(side,texture)
    glove.group.position.set(side*.285,-.075,.11)
    glove.group.rotation.set(-.15,-side*.3,-side*.15)
    glove.fingers.forEach(finger=>finger.rotation.x=.25)
    group.add(glove.group)
  }
  return group
}
