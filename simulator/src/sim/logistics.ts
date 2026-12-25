import { forkOffset, sites, slot } from '../model'
import type { DockSite, Game, Pose, Point, Worker } from '../model'
import { approach, distance, offset, wrap } from './physics'

export const CAPACITY=39
export const GOAL=20
export const pallet=(g:Game,place:'loading'|'line'|'reserve')=>g.pallets.find(p=>p.place===place)
export function serial(g:Game,prefix:string) {
  g.serial=(g.serial??0)+1
  return prefix+'-'+g.serial
}
export function prepareLoading(g:Game) {
  if(g.stock===0 || pallet(g,'loading')) return
  // The rack dispenses a new empty pallet after the forks leave the platform.
  if(distance(g.fork,sites.loading)<1.6 || distance(offset(g.fork),sites.loading)<1.3) return
  g.pallets.push({...sites.loading,place:'loading',count:0,id:serial(g,'P'),y:0,sacks:[]})
}

export interface Job {
  action:'pick'|'drop'
  label:string
  target:Point
  site:DockSite
  item:string
}
export function deliveries(g:Game):Job[] {
  const f=g.fork
  if(f.dock || g.done) return []
  const line=pallet(g,'line'),reserve=pallet(g,'reserve'),loading=pallet(g,'loading')
  const jobs:Job[]=[]
  const next=g.stored.length
  if(f.cargo==='big') {
    if(next<GOAL) jobs.push({action:'drop',target:slot(next),label:'Сдать на склад · место '+(next+1),site:'warehouse',item:'big'})
  } else if(f.cargo) {
    if(!line && g.stage!=='ready' && g.stage!=='transit' && g.filled<39)
      jobs.push({action:'drop',target:sites.line,label:'Подать палету на фасовку',site:'line',item:f.cargo})
    if(!reserve) jobs.push({action:'drop',target:sites.reserve,label:'Оставить палету в резерве',site:'reserve',item:f.cargo})
  } else {
    if(g.stage==='ready') jobs.push({action:'pick',target:sites.rig,label:'Поднять биг-бэг · 975 кг',site:'rig',item:'big'})
    if(!line && reserve && g.stage!=='ready' && g.stage!=='transit' && g.filled<39)
      jobs.push({action:'pick',target:sites.reserve,label:'Забрать палету из резерва',site:'reserve',item:reserve.id})
    const manual=f.driver && !(g.mode==='bot' && f.driver==='p2')
    const reserved=Object.values(g.workers).some(w=>w.source==='truck')||g.loose?.some(p=>p.source==='truck')
    if(loading && !reserved && (loading.count===CAPACITY || (loading.count>0 && (manual||!g.stock))) && (!reserve || !line) && g.stage!=='ready' && g.stage!=='transit' && g.filled<39)
      jobs.push({action:'pick',target:sites.loading,label:'Поднять палету · 975 кг',site:'loading',item:loading.id})
  }
  return jobs
}
export function bayPose(site:DockSite,count:number):Pose {
  if(site==='warehouse') return {...slot(count),z:15.4-forkOffset,yaw:Math.PI}
  return {...sites[site],z:sites[site].z+forkOffset,yaw:0}
}
export function inReach(g:Game,job:Job) {
  const bay=bayPose(job.site,g.stored.length)
  const dx=Math.abs(g.fork.x-bay.x),dz=Math.abs(g.fork.z-bay.z)
  return dx < (job.site==='warehouse'?1.45:1.62) && dz < 1.95 &&
    Math.abs(wrap(g.fork.yaw-bay.yaw))<1.23 && Math.abs(g.fork.speed)<2.6
}
export function startDock(g:Game,job:Job) {
  g.fork.speed=0
  g.fork.dock={site:job.site,item:job.item,phase:'align'}
}
export function updateDock(g:Game,w:Worker,dt:number) {
  const f=g.fork,d=f.dock
  if (!d) return
  if(d.phase==='align') {
    // Model the last metres of straightening and engaging the forks continuously.
    const bay=bayPose(d.site,g.stored.length)
    const length=distance(f,bay)
    const step=length>0 ? Math.min(1,dt*1.75/length) : 1
    f.x+=(bay.x-f.x)*step
    f.z+=(bay.z-f.z)*step
    f.yaw=wrap(approach(f.yaw,f.yaw+wrap(bay.yaw-f.yaw),dt*1.8))
    f.lift=approach(f.lift,f.cargo?.26:0,dt*1.1)
    if (length<.001 && Math.abs(wrap(bay.yaw-f.yaw))<.001 && Math.abs(f.lift-(f.cargo?.26:0))<.001) {
      if(!f.cargo) {
        f.cargo=d.item
        if(d.item==='big') g.stage='transit'
        else g.pallets.find(p=>p.id===d.item)!.place='fork'
        d.phase='raise'
      } else d.phase='lower'
    }
  } else if(d.phase==='raise') {
    f.lift=approach(f.lift,.33,.64*dt)
    if(f.lift>=.33) delete f.dock
  } else {
    f.lift=approach(f.lift,0,.52*dt)
    if(f.lift>0) return
    const p=g.pallets.find(p=>p.id===d.item)
    if(d.site==='warehouse') {
      g.stored.push('B-'+(g.stored.length+1))
      g.stats.cycles.push(g.elapsed-g.stats.cycles.reduce((sum,t)=>sum+t,0))
      g.filled=0
      g.stage='empty'
      g.done=g.stored.length===GOAL
      g.pallets=g.pallets.filter(p=>p.place!=='line'||p.count>0)
    } else if(p && (d.site==='line'||d.site==='reserve')) {
      Object.assign(p,sites[d.site],{place:d.site,y:0})
    }
    g.stats.trips++
    w.trips++
    f.cargo=null
    delete f.dock
  }
}
export function moveCargo(g:Game) {
  if(!g.fork.cargo || g.fork.cargo==='big') return
  const p=g.pallets.find(p=>p.id===g.fork.cargo)
  if(p) Object.assign(p,offset(g.fork),{y:g.fork.lift})
}
