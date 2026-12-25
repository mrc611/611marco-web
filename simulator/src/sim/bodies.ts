import {Body, World, Box, Cylinder, Vec3, SAPBroadphase, Quaternion} from 'cannon-es'
import {slot,forkOffset,type Game,type Loose,type Worker} from '../model'
import {blocked,dropPoint,nearestFree} from './space'
export function clutter():Loose[]{
  const props:Loose[]=[]
  function put(kind:'drum'|'crate',x:number,z:number,base=0){
    props.push({id:'D'+props.length,kind,x,z,y:base+(kind==='crate'?.225:.45),q:[0,0,0,1],spin:[0,0,0],v:[0,0,0],asleep:true})
  }
  for(const [x,z] of [[-11.6,-5.4],[-12.27,-5.8],[-12.3,-5.08],[-2.1,-7.9],[14.9,1.3],[-13.8,9.1]])put('drum',x,z)
  for(const [x,z] of [[-10.93,-5.48],[-11.26,-4.91],[2.35,-6.1],[3,-6.26],[14,1.8],[-13.3,9.8]])put('crate',x,z)
  put('crate',2.35,-6.1,.451)
  return props
}
export function release(g:Game,w:Worker){
  if(!w.heldId || w.held!=='sack')return
  // Pick a clear spot from a fan in front of the worker so a stumble beside a
  // wall, door, pallet or the forklift never drops the sack out of the hall.
  const drop=dropPoint(g,w),yaw=Math.atan2(-drop.dx,-drop.dz)
  const room=(g.loose??=clutter())
  room.push({id:w.heldId,kind:'sack',x:drop.x,z:drop.z,y:1.28,
    source:w.source,q:[0,Math.sin(yaw/2),0,Math.cos(yaw/2)],
    v:[drop.dx*.9+(w.vx||0)*.3,-.24,drop.dz*.9+(w.vz||0)*.3],spin:[.65,.19,-.45],asleep:false})
  w.held=null;w.heldId=null;delete w.source
}

// Any prop that somehow leaves the playable floor is returned to the nearest
// walkable point instead of falling forever or getting lost inside a wall.
// A sack lying partly inside a solid obstacle is nudged out the same way;
// keeping its ID and source makes the recovery action able to pick it up.
function keepInside(g:Game,p:Loose,b:Body){
  const bag=p.kind==='sack',half=bag?.11:p.kind==='drum'?.45:.225
  const x=b.position.x,y=b.position.y,z=b.position.z
  const inside=Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) &&
    Math.abs(x)<=16.1 && z>=-9.65 && z<=16.1 && y>=-.5
  const buried=inside && bag && y<.2 && blocked(g,{x,z},.02)
  if(inside && !buried)return false
  const spot=nearestFree(g,Number.isFinite(x)?x:0,Number.isFinite(z)?z:0)
  b.position.set(spot.x,buried?half+Math.max(0,y):half,spot.z)
  b.velocity.setZero();b.angularVelocity.setZero()
  b.quaternion.setFromAxisAngle(up,bag?(Math.atan2(-p.v[0],-p.v[2])||0):0)
  b.wakeUp()
  return true
}
const half=(x:number,y:number,z:number)=>new Box(new Vec3(x/2,y/2,z/2))
const up=new Vec3(0,1,0)
const scenes=new WeakMap<Game,Physics>()
class Physics{
  world=new World({gravity:new Vec3(0,-9.81,0),allowSleep:true})
  movers=new Map<string,Body>()
  props=new Map<string,Body>()
  constructor(){
    this.world.broadphase=new SAPBroadphase(this.world)
    this.world.defaultContactMaterial.friction=.58
    this.world.defaultContactMaterial.restitution=.08
    const box=(x:number,y:number,z:number,a:number,b:number,c:number)=>{
      this.world.addBody(new Body({shape:half(a,b,c),position:new Vec3(x,y,z)}))
    }
    box(0,-.25,0,36,.5,36)
    for(const s of [-1,1])box(16.55*s,2,0,.3,4,36)
    box(0,2,-10.15,36,4,.3);box(0,2,16.55,36,4,.3)
    box(-8,1.9,-11,2.74,3.8,10)
    box(7,.54,-6,1.52,1.08,1.18)
    box(13,1.24,-6,2.7,2.48,1.2)
    box(16,1.15,0,1.36,2.3,3.24)
    for(const s of [-1,1])for(const e of [-1,1])box(9+s*.75,1.4,-6+e*.65,.13,2.8,.13)
    box(9,.08,-6,1.23,.16,1.05)
  }
  step(g:Game,dt:number){
    const items=g.loose!,used=new Set<string>()
    let changes=false
    const mover=(id:string,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0)=>{
      used.add(id)
      let b=this.movers.get(id)
      if(!b){
        b=new Body({type:Body.KINEMATIC,shape:half(w,h,d),position:new Vec3(x,y,z)})
        this.world.addBody(b);this.movers.set(id,b)
      }
      if(Math.abs(b.position.x-x)+Math.abs(b.position.y-y)+Math.abs(b.position.z-z)>.00001){
        b.velocity.set((x-b.position.x)/dt,(y-b.position.y)/dt,(z-b.position.z)/dt)
        if(b.velocity.length()>10){b.velocity.setZero();b.position.set(x,y,z)}
      }else b.velocity.setZero()
      b.quaternion.setFromAxisAngle(up,yaw);b.aabbNeedsUpdate=true
      return b
    }
    const f=g.fork,c=Math.cos(f.yaw),s=Math.sin(f.yaw)
    mover('fork',f.x,1.13,f.z,1.38,2.26,2.2,f.yaw)
    for(const side of [-1,1]){
      mover('t'+side,f.x-1.68*s+side*.315*c,f.lift+.065,f.z-1.68*c-side*.315*s,.13,.092,1.09,f.yaw)
      const a=side*(g.doors??0)*4.701
      mover('door'+side,-8+side*(1.4-.75*Math.cos(a)),2.39,-5.79+side*.75*Math.sin(a),1.4,2.6,.16,a)
    }
    if(g.stage!=='empty'){
      const on=f.cargo==='big'
      mover('big',on?f.x-forkOffset*s:9,.78+(on?f.lift:0),on?f.z-forkOffset*c:-6,1.11,1.56,1.04,on?f.yaw:0)
    }
    for(let i=0;i<g.stored.length;i++)mover('stored'+i,slot(i).x,.82,15.4,1.21,1.64,1.1)
    for(const p of g.pallets){
      const h=.16+Math.ceil(p.count/5)*.155
      mover(p.id+'-'+h,p.x,p.y+h/2,p.z,1.2,h,1.04,p.place==='fork'?f.yaw:0)
    }
    if(g.table!=='empty')mover('table',7,1.17,-6,.6,.18,.4)
    for(const w of Object.values(g.workers))if(w.active&&!w.driving){
      const down=(w.fall??0)>.6
      mover(w.id+down,w.x,down?.23:.88,w.z,.54,down?.45:1.76,down?1.32:.48,w.yaw)
      if(w.held)mover('held'+w.id,w.x-.5*Math.sin(w.yaw),1.34,w.z-.5*Math.cos(w.yaw),.55,.2,.31,w.yaw)
    }
    for(const [id,b] of this.movers)if(!used.has(id)){this.world.removeBody(b);this.movers.delete(id)}
    for(const [id,b] of this.props)if(!items.some(p=>p.id===id)){this.world.removeBody(b);this.props.delete(id);changes=true}
    for(const p of items)if(!this.props.has(p.id)){
      const drum=p.kind==='drum',bag=p.kind==='sack'
      const b=new Body({mass:bag?25:drum?54:11,shape:drum?new Cylinder(.29,.29,.9,12):bag?half(.58,.17,.38):half(.58,.45,.46),
        position:new Vec3(p.x,p.y,p.z),quaternion:new Quaternion(...p.q),
        velocity:new Vec3(...p.v),angularVelocity:new Vec3(...p.spin),
        linearDamping:bag?.5:.2,angularDamping:bag?.72:.33,sleepSpeedLimit:.16,sleepTimeLimit:.55})
      this.props.set(p.id,b);this.world.addBody(b)
      if(p.asleep)b.sleep()
      changes=true
    }
    for(const b of this.movers.values()) {
      if(!b.velocity.lengthSquared() && !changes)continue
      for(const body of this.props.values())if(body.sleepState===Body.SLEEPING && b.position.distanceSquared(body.position)<2.5)body.wakeUp()
    }
    this.world.step(dt)
    for(const p of items){
      const b=this.props.get(p.id)!
      const removed=p.asleep && b.sleepState===Body.SLEEPING
      // A sleeping prop is left untouched unless it is a sack saved or left
      // inside a solid footprint, in which case it is nudged out and woken.
      if(removed){
        if(p.kind!=='sack' || !keepInside(g,p,b))continue
      } else keepInside(g,p,b)
      p.asleep=b.sleepState===Body.SLEEPING
      p.x=b.position.x;p.z=b.position.z;p.y=b.position.y
      p.q=b.quaternion.toArray();p.v=b.velocity.toArray();p.spin=b.angularVelocity.toArray()
      changes=true
    }
    if(changes)g.physicsVersion=(g.physicsVersion??0)+1
  }
}
const clocks=new WeakMap<Game,number>()
export function simulateBodies(g:Game,dt:number){
  const items=g.loose??=clutter()
  // Skip islands when every free body is asleep and traffic is outside the broad phase.
  const f=g.fork
  if(!items.some(p=>!p.asleep || (p.x-f.x)**2+(p.z-f.z)**2<8 ||
    Object.values(g.workers).some(w=>w.active&&(w.x-p.x)**2+(w.z-p.z)**2<1.4))) {scenes.delete(g);return}
  let scene=scenes.get(g)
  if(!scene){scene=new Physics();scenes.set(g,scene)}
  let t=(clocks.get(g)||0)+dt
  while(t>=1/60){scene.step(g,1/60);t-=1/60}
  clocks.set(g,t)
}
