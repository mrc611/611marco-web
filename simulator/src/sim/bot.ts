import type { Game, Input, Point } from '../model'
import { sites } from '../model'
import { bearing, clamp, distance, footBlocked, offset, wrap } from './physics'
import { act } from './production'
import { deliveries, inReach } from './logistics'
import { tasks, nearby } from './tasks'
import type { Task } from './tasks'

interface Plan {
  wait:number
  job?:string
  final?:boolean
  exitLane?:number
  detour?:Point[]
  action?:string
}
const plans=new WeakMap<Game,Plan>()
const idle=():Input=>({forward:0,right:0,lift:0,brake:false,sprint:false,yaw:0})
const speed=(g:Game)=>[0,.57,.82,1][g.botSpeed]
function execute(g:Game,plan:Plan,action:string) {
  act(g,'p2',action)
  plan.wait=[0,.86,.42,.17][g.botSpeed]
  delete plan.detour
}

// Walk the unobstructed route first. When another worker parks the truck across
// the path, search quarter-metre cells for the nearest free interaction position.
function route(g:Game,t:Task):Point[] {
  const w=g.workers.p2
  const queue=[{x:w.x,z:w.z,prev:-1}]
  const visited=new Set<number>()
  for(let i=0;i<queue.length;i++) {
    const pos=queue[i]!
    if(nearby(g,{...w,x:pos.x,z:pos.z},t)) {
      const path:Point[]=[]
      for(let j=i;j>0;j=queue[j]!.prev) path.push(queue[j]!)
      return path.reverse()
    }
    for(const [x,z] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]) {
      const p={x:pos.x+x!,z:pos.z+z!,prev:i}
      const key=Math.round(p.x*4)*200+Math.round(p.z*4)
      if(visited.has(key) || footBlocked(g,p) || footBlocked(g,{x:(p.x+pos.x)*.5,z:(p.z+pos.z)*.5})) continue
      visited.add(key)
      queue.push(p)
    }
  }
  return []
}
function go(g:Game,plan:Plan,t:Task) {
  const w=g.workers.p2
  if(t.action!==plan.action) {delete plan.detour; plan.action=t.action}
  if(nearby(g,w,t) && (t.action==='enter' || distance(w,t.target)<1.49 || plan.detour!==undefined)) {
    w.yaw=bearing(w,t.target)
    execute(g,plan,t.action)
    return
  }
  if(plan.detour?.length && distance(w,plan.detour[0]!)<.048) plan.detour.shift()
  const goal=t.target===sites.service ? {x:14.6,z:0} :
    t.action==='enter'?t.target : {x:t.target.x,z:t.target.z+1.21}
  const dest=plan.detour?.[0]??goal
  const yaw=bearing(w,dest)
  if(footBlocked(g,offset({...w,yaw},.14))) {
    plan.detour=route(g,t)
    if(!plan.detour.length) {plan.wait=.45;return}
  }
  return {...idle(),forward:plan.detour?.length?Math.min(speed(g),distance(w,plan.detour[0])*8):speed(g),yaw:bearing(w,plan.detour?.[0]??goal)}
}

function driveBot(g:Game,plan:Plan) {
  const f=g.fork
  const input=idle()
  if(f.dock) return input
  const job=deliveries(g)[0]
  if(job && inReach(g,job) && Math.abs(f.speed)<.5) {
    execute(g,plan,job.action)
    delete plan.job
    return input
  }
  const key=job?.action+':'+job?.site
  if(plan.job!==key) { plan.job=key; plan.final=false }
  // A teammate may leave the cab behind the equipment row. Move along the
  // rear aisle and exit through a clear gap before approaching the marked bay.
  if(f.z < -7 && plan.exitLane===undefined) plan.exitLane=f.x<-8?-12:f.x<0?-2:2
  if(plan.exitLane!==undefined) {
    if(f.lift<1.3)return {...input,lift:1}
    if(f.z>-3) delete plan.exitLane
    else {
      const side=Math.abs(f.x-plan.exitLane)>.33
      if(side && f.z>-8 && Math.abs(Math.cos(f.yaw))>.5) {
        return {...input,forward:Math.sign(Math.cos(f.yaw))*.35}
      }
      const hint={x:plan.exitLane,z:side?-8.36:-2}
      const angle=wrap(f.yaw-bearing(f,hint))
      input.right=clamp(angle*4,-1,1)
      if(Math.abs(angle)>.16) input.brake=true
      else input.forward=Math.min(.5,distance(f,hint)*.26)
      return input
    }
  }
  const pullingOut=(f.z<-1.12 && Math.cos(f.yaw)>.7) || (f.z>10 && Math.cos(f.yaw)<-.7)
  if(!plan.final && pullingOut) return {...input,forward:-speed(g)}
  if(!job) {
    if(Math.abs(f.speed)<.25) execute(g,plan,'exit')
    return {...input,brake:true}
  }
  const south=job.site==='warehouse'
  // Keep room to swing a loaded mast before entering the end bays.
  const approach={x:clamp(job.target.x,-13,13),z:south?8:.5}
  if(distance(f,approach)<.6) plan.final=true
  const target=plan.final?job.target:approach
  const delta=wrap(f.yaw-bearing(f,target))
  input.right=clamp(delta*3,-1,1)
  if(plan.final && inReach(g,job)) return {...input,brake:true}
  if(Math.abs(delta)>.25) input.brake=true
  else input.forward=Math.min(speed(g),Math.max(.12,distance(f,target)*.21))
  return input
}

export function botInput(g:Game,dt:number):Input|undefined {
  const w=g.workers.p2
  if(!w.active) return
  let plan=plans.get(g)
  if(!plan) {plan={wait:0};plans.set(g,plan)}
  plan.wait-=dt
  if(plan.wait>0) return
  if(w.driving) return driveBot(g,plan)
  if(!w.mask) {execute(g,plan,'mask');return}
  if(w.dirt>.62) {execute(g,plan,'wipe');return}
  if(g.table==='pouring' && g.pourBy===w.id) return
  const all=tasks(g,w)
  const t=all.find(t=>{
    if(t.action==='enter') return !!(deliveries(g).length||g.fork.dock)
    if(t.action==='restock') return Object.values(g.supplies).includes(0)
    return true
  })
  if(t) return go(g,plan,t)
}
