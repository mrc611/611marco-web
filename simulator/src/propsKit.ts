import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI, steel = 0xa5b0b7, ink = 0x20262b, black = 0x11151a, orange = 0xf45418, amber = 0xffae10, blue = 0x215b81
export function canvas(w:number,h:number) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d')!
}
export function texture(ctx:CanvasRenderingContext2D) {
  const t=new T.CanvasTexture(ctx.canvas)
  t.anisotropy=4; t.colorSpace=T.SRGBColorSpace
  return t
}

const paint = canvas(2048,2048)
paint.fillStyle='#fff'
paint.fillRect(0,0,2048,2048)
const atlas=texture(paint)
const finish = new T.MeshStandardMaterial({map:atlas,vertexColors:true,roughness:.7,metalness:.14})
const decals = new Map<string,[number,number,number,number]>()
let cursor=0
function label(name:string, draw:(c:CanvasRenderingContext2D)=>void) {
  const x=cursor%4*512+4, y=Math.floor(cursor/4)*256+4
  paint.save(); paint.translate(x,y); paint.beginPath(); paint.rect(0,0,504,248); paint.clip()
  draw(paint); paint.restore()
  decals.set(name,[x,y,504,248]);cursor++
}
export function word(c:CanvasRenderingContext2D,txt:string,x:number,y:number,size:number,color:string, maxWidth=480) {
  c.font='900 '+size+'px Arial, sans-serif'; c.fillStyle=color
  c.fillText(txt,x,y,maxWidth)
}
export function brand(c:CanvasRenderingContext2D,y:number,color:string,accent=color) {
  c.save(); c.translate(28,y); c.transform(1,0,-.34,1,0,0)
  c.fillStyle=accent
  for(let i=0;i<3;i++) c.fillRect(30*i,0,21,72)
  word(c,'ВЕКТОР',105,72,91,color,345)
  c.restore()
}
const dark='#112435', white='#faf9eb'
label('brand',c=>{
  brand(c,55,dark,'#f3460d')
  word(c,'ГРУЗОВАЯ   ЛОГИСТИКА',44,187,35,dark,396)
})
label('code',c=>{
  c.fillStyle='#c9350d'; c.fillRect(0,0,504,248)
  word(c,'VTKU   571064  8',18,103,65,white)
  word(c,'4 5 G 1',20,210,62,white)
})
label('weight',c=>{
  c.fillStyle='#b6330e'; c.fillRect(0,0,504,248)
  ;['MAX. GR.      30 480 KG','TARE              3 800 KG','NET                26 680 KG','CU.CAP.         76.4 M³'].forEach((s,i)=>word(c,s,12,56*i+53,42,white))
})
label('warning', c=>{
  c.fillStyle='#ffcd13'; c.fillRect(0,0,504,248)
  c.lineWidth=10; c.strokeStyle=dark; c.strokeRect(10,10,484,228)
  word(c,'ВНИМАНИЕ',40,102,74,dark,422);word(c,'ВЫСОТА  3,8 М',44,191,58,dark,415)
})
label('freight',c=>{
  word(c,'RU - 554 / 8701',15,68,54,dark)
  word(c,'ПАРТИЯ   73-19    •    25.12',14,108,35,dark)
  for(let i=0;i<120;i++) if(Math.sin(i*3.21)>.1)c.fillRect(15+3.9*i,132,i%3+2,89)
})
label('plate', c=>{
  c.strokeStyle=dark;c.lineWidth=10;c.strokeRect(6,6,491,235)
  word(c,'М 674 ОК',15,193,177,dark,352)
  word(c,'196',388,123,104,dark,101); word(c,'RUS',390,195,54,dark,98)
})
label('stripes',c=>{
  c.fillStyle='#ffc01c';c.fillRect(0,0,504,248)
  c.transform(1,0,-.4,1,0,0);c.fillStyle='#1c252a'
  for(let i=0;i<8;i++) c.fillRect(85*i,0,43,248)
})
label('fork',c=>{
  c.fillStyle='#212933';c.fillRect(0,0,504,248)
  word(c,'V25',46,204,213,white,425)
})
label('fibc',c=>{
  brand(c,25,dark,'#eb4e22')
  word(c,'КОАГУЛЯНТ   /   975 кг',14,208,53,dark,477)
})
for(const [i, name] of ['БИГ-БЭГИ','ВКЛАДЫШИ','ШНУР','СЕРВИС','МАССА, КГ'].entries()){
  label('label'+i,c=>{
    c.fillStyle='#18374d'; c.fillRect(0,0,504,248)
    word(c,name,27,178,146,white,450)
  })
}

// A single draw for all rigid parts of each assembly. Use the same material
// for metalwork, coloured hardware and painted surfaces with atlas labels.
export class Kit {
  parts:T.BufferGeometry[]=[]
  add(source:T.BufferGeometry,color:number,x:number,y:number,z:number,rx=0,ry=0,rz=0,decal?:string) {
    let g=source
    if(source.index) {g=source.toNonIndexed();source.dispose()}
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
    const shade=new T.Color(color), uv=g.getAttribute('uv')
    const colors=new Float32Array(uv.count*3)
    const box=decal?decals.get(decal):null
    for(let i=0;i<uv.count;i++){
      shade.toArray(colors,i*3)
      if(box) uv.setXY(i,(box[0]+box[2]*uv.getX(i))/2048,1-(box[1]+box[3]*(1-uv.getY(i)))/2048)
      else uv.setXY(i,.86,.94/4)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    this.parts.push(g)
  }
  b(c:number,x:number,y:number,z:number,w:number,h:number,d:number,r=0,rx=0,ry=0,rz=0){
    this.add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
  }
  cyl(c:number,x:number,y:number,z:number,r:number,h:number,rz=0,rx=0,n=12){
    this.add(new T.CylinderGeometry(r,r,h,n),c,x,y,z,rx,0,rz)
  }
  ring(c:number,x:number,y:number,z:number,r:number,t:number,rx=0,ry=0) {
    this.add(new T.TorusGeometry(r,t,7,24),c,x,y,z,rx,ry)
  }
  sign(name:string,x:number,y:number,z:number,w:number,h:number,ry=0,rx=0) {
    this.add(new T.PlaneGeometry(w,h),0xffffff,x,y,z,rx,ry,0,name)
  }
  geometry(){
    const result=mergeGeometries(this.parts)
    for(const p of this.parts)p.dispose()
    this.parts.length=0
    return result
  }
  mesh(parent?:T.Object3D,x=0,y=0,z=0){
    const m=new T.Mesh(this.geometry(),finish)
    m.castShadow=m.receiveShadow=true
    m.position.set(x,y,z)
    parent?.add(m)
    return m
  }
  instances(parent:T.Object3D,n:number) {
    const m=new T.InstancedMesh(this.geometry(),finish,n)
    m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }
}

const ao = canvas(64,64)
const gradient=ao.createRadialGradient(32,32,2,32,32,32)
gradient.addColorStop(0,'rgba(0,0,0,.83)')
gradient.addColorStop(.48,'rgba(0,0,0,.51)')
gradient.addColorStop(1,'rgba(0,0,0,0)')
ao.fillStyle=gradient;ao.fillRect(0,0,64,64)
const shadow=new T.MeshBasicMaterial({map:texture(ao),transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry(1,1)
// Ground-plane contact shadows are batched per scene: every contact quad shares
// one material and geometry, so all of them cost a single instanced draw call.
const ground=new T.PlaneGeometry(1,1).rotateX(-pi/2)
export class ContactBatch {
  mesh:T.InstancedMesh
  private next=0;
  private pos=new T.Vector3();
  private quat=new T.Quaternion();
  private scale=new T.Vector3();
  private up=new T.Vector3(0,1,0);
  private mat=new T.Matrix4();
  private zero=new T.Matrix4().makeScale(0,0,0);
  constructor(parent:T.Object3D,capacity:number) {
    this.mesh=new T.InstancedMesh(ground,shadow,capacity)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=1
    for(let i=0;i<capacity;i++)this.mesh.setMatrixAt(i,this.zero)
    this.mesh.instanceMatrix.needsUpdate=true
    parent.add(this.mesh)
  }
  add(visible:boolean,x:number,z:number,w:number,d:number,rot=0,y=.013) {
    return this.set(this.next++,visible,x,z,w,d,rot,y)
  }
  set(slot:number,visible:boolean,x:number,z:number,w:number,d:number,rot=0,y=.013) {
    this.pos.set(x,y,z)
    this.quat.setFromAxisAngle(this.up,rot)
    if(visible)this.scale.set(w,1,d);else this.scale.set(0,0,0)
    this.mat.compose(this.pos,this.quat,this.scale)
    this.mesh.setMatrixAt(slot,this.mat)
    this.mesh.instanceMatrix.needsUpdate=true
    return slot
  }
}
const batches=new WeakMap<T.Object3D,ContactBatch>()
export function contacts(scene:T.Object3D,capacity=96) {
  let b=batches.get(scene)
  if(!b){b=new ContactBatch(scene,capacity);batches.set(scene,b)}
  return b
}
export function contact(parent:T.Object3D,x:number,y:number,z:number,w:number,d:number) {
  const p=new T.Mesh(plane,shadow)
  p.rotation.x=-pi/2; p.position.set(x,y+.013,z);p.scale.set(w,d,1)
  parent.add(p)
  return p
}
export const sides = [-1,1]
