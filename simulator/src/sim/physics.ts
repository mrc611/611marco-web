import {release} from './bodies'
import { sites, forkOffset } from '../model'
import type { Game, Input, Point, Pose, Worker } from '../model'
import { blocked, cargoBlocked, footBlocked, forkTipBlocked, nearestFree } from './space'
export { blocked, cargoBlocked, dropPoint, footBlocked, forkTipBlocked, nearestFree } from './space'

export const clamp = (v:number,min:number,max:number) => Math.max(min,Math.min(v,max))
export const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.z-b.z)
export const wrap = (yaw:number) => Math.atan2(Math.sin(yaw),Math.cos(yaw))
export const bearing = (a:Point,b:Point) => Math.atan2(a.x-b.x,a.z-b.z)
export const approach = (now:number,end:number,delta:number) => now+clamp(end-now,-delta,delta)
export const offset = (p:Pose,d=forkOffset):Point => ({x:p.x-d*Math.sin(p.yaw),z:p.z-d*Math.cos(p.yaw)})
export function safe(v:number) {
  return Number.isFinite(v) ? clamp(v,-1,1) : 0
}

// Moving machinery or a newly dropped load can enter a stationary worker's
// footprint. Resolve the overlap toward the nearest clear point each frame.
export function separate(g:Game,w:Worker) {
  if(!w.active || w.driving)return
  const other=g.workers[w.id==='p1'?'p2':'p1']
  if(other.active && !other.driving){
    const d=distance(w,other),r=(w.fall||other.fall)?.9:.59
    if(d<r){
      const speed=Math.hypot((w.vx||0)-(other.vx||0),(w.vz||0)-(other.vz||0))
      if(speed>5){trip(g,w);trip(g,other)}
      const candidate={x:other.x+(d?(w.x-other.x)/d:1)*r,z:other.z+(d?(w.z-other.z)/d:0)*r}
      if(!footBlocked(g,candidate))Object.assign(w,candidate)
    }
  }
  if(!footBlocked(g,w))return
  if(Math.abs(g.fork.speed)>1.25 && distance(w,g.fork)<3.3){
    trip(g,w)
    if(g.mode!=='bot'||g.fork.driver!=='p2')g.fork.speed=0
  }
  for(let r=.04;r<3;r+=.08) {
    for(let i=0;i<12;i++) {
      const p=offset({x:w.x,z:w.z,yaw:i*Math.PI/6},r)
      if(!footBlocked(g,p)) {Object.assign(w,p);return}
    }
  }
}

export function walk(g:Game,w:Worker,input:Input,dt:number) {
  if(Number.isFinite(input.yaw)) w.yaw=wrap(input.yaw)
  const a=safe(input.forward),b=safe(input.right),c=Math.cos(w.yaw),s=Math.sin(w.yaw)
  // A carried load reduces walking speed and rules out sprinting.
  const mass=w.held==='sack'?25:w.held?3:0
  const speed=(input.sprint && mass===0 ? 5.6:3.65) / (1+mass/70)
  const gain=speed/Math.max(1,Math.hypot(a,b))
  const auto=g.mode==='bot'&&w.id==='p2'
  const accel=auto?100:dt*((a||b)?13:19)/(1+mass/65)
  w.vx=approach(w.vx||0,gain*(b*c-a*s),accel)
  w.vz=approach(w.vz||0,gain*(-a*c-b*s),accel)
  const x=w.x+dt*w.vx,z=w.z+dt*w.vz
  if (!footBlocked(g,{x,z:w.z})) w.x=x
  else w.vx=0
  if (!footBlocked(g,{x:w.x,z})) w.z=z
  else w.vz=0
  const travel=dt*Math.hypot(w.vx,w.vz)
  w.stride=(w.stride||0)+travel
  if(!w.stumbleAt)w.stumbleAt=12+Math.random()*42
  w.stumbleAt-=travel*(input.sprint?1.75:mass?1.34:1)
  if(w.stumbleAt<=0 && !(auto && w.held))trip(g,w)
}

export function trip(g:Game,w:Worker){
  if(w.driving||w.fall||!w.active)return
  w.fall=2.35;w.side=Math.random()<.5?-1:1
  w.stumbleAt=55+Math.random()*160
  release(g,w)
}
export function recover(g:Game,w:Worker,dt:number){
  w.fall=Math.max(0,(w.fall||0)-dt)
  const drag=Math.exp(-dt*7)
  w.vx=(w.vx||0)*drag;w.vz=(w.vz||0)*drag
  const p={x:w.x+w.vx*dt,z:w.z+w.vz*dt}
  if(!footBlocked(g,p))Object.assign(w,p)
}
export function fallPose(w:Worker){
  const t=2.35-(w.fall||0)
  const smooth=(n:number)=>{const a=clamp(n,0,1);return a*a*(3-2*a)}
  return smooth(t/.52)*(1-smooth((t-1.12)/1.23))
}

export function parkWorker(g:Game,w:Worker) {
  // Leave the cab on either free side, never inside a loaded pallet or wall.
  const f=g.fork
  for (const r of [1.3,1.8,2.3,3,4]) {
    for (const a of [1,-1,2,0,.5,-.5,1.5,-1.5]) {
      const p=offset({...f,yaw:f.yaw+a*Math.PI/2},r)
      if (!footBlocked(g,p)) { Object.assign(w,p); return }
    }
  }
}

function truckBlocked(g:Game,p:Pose) {
  // Two body circles cover the chassis; fork tips are checked where they sweep
  // and cargo uses its oriented footprint so corners never clip walls or racks.
  return blocked(g,offset(p,-.49),.64) || blocked(g,offset(p,.4),.64)
    || (!g.fork.cargo && [-.315,.315].some(l=>{
      const tip=offset(p,2.18)
      tip.x+=Math.cos(p.yaw)*l;tip.z-=Math.sin(p.yaw)*l
      return forkTipBlocked(g,tip)
    }))
    || (!!g.fork.cargo && cargoBlocked(g,offset(p),p.yaw,g.fork.cargo==='big'))
}

export function drive(g:Game,input:Input|undefined,dt:number) {
  const f=g.fork
  const a=safe(input?.forward ?? 0), steer=safe(input?.right ?? 0)
  const mass=1650+(f.cargo==='big'?975:(g.pallets.find(p=>p.id===f.cargo)?.count||0)*25)
  const stability=f.cargo?1/(1+.42*f.lift):1
  const target=input?.brake?0:a*(a<0?3.2:5.1)*Math.sqrt(1650/mass)*stability
  const acceleration=input?.brake?10:!a?5.8:6300/mass
  f.speed=approach(f.speed,target,dt*acceleration)
  f.lift=clamp(f.lift+safe(input?.lift ?? 0)*dt*.85,0,1.5)
  // Low-speed pivot steering remains available in very tight bays.
  const yaw=wrap(f.yaw-steer*dt*(1.96-.16*Math.abs(f.speed))*stability)
  if (!truckBlocked(g,{...f,yaw})) f.yaw=yaw
  const next=offset(f,f.speed*dt)
  if (!truckBlocked(g,{...next,yaw:f.yaw})) Object.assign(f,next)
  else f.speed=Math.abs(f.speed)>1?-f.speed*.12:0
}
