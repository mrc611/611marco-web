import {clutter,simulateBodies} from './bodies'
import { botInput } from './bot'
import type { Game, Input, Mode, Worker } from '../model'
import { drive, walk, separate, recover } from './physics'
import { prepareLoading, updateDock, moveCargo } from './logistics'
import { pour } from './production'
import { stockLevels } from './tasks'

export { options } from './tasks'
export { act, leave } from './production'

export function createGame(mode:Mode):Game {
  const worker=(id:string,x:number,active:boolean):Worker=>({
    id,x,z:1,yaw:.22,active,driving:false,held:null,heldId:null,mask:false,dirt:0,
    moved:0,poured:0,trips:0,seconds:0,
  })
  const g:Game={
    mode,elapsed:0,done:false,
    workers:{p1:worker('p1',-3.5,true),p2:worker('p2',-5,mode==='bot')},botSpeed:2,
    loose:clutter(),doors:0,open:false,stock:780,pallets:[],
    fork:{x:0,z:1.5,yaw:0,driver:null,speed:0,lift:0,cargo:null},
    stage:'empty',filled:0,table:'empty',pour:0,blade:19,
    supplies:{...stockLevels},stored:[],
    stats:{unload:0,pallets:0,trips:0,transport:0,cycles:[],blades:0,bags:0,liners:0,cords:0,idle:0},
  }
  prepareLoading(g)
  return g
}

function step(g:Game,inputs:Record<string,Input>,dt:number) {
  const f=g.fork
  if(!g.done)g.elapsed+=dt
  g.doors=Math.max(0,Math.min(1,(g.doors??Number(g.open))+(g.open?dt:-dt)*.74))
  for(const w of Object.values(g.workers)) {
    if (!w.active) continue
    if(!g.done)w.seconds+=dt
    if(w.fall){recover(g,w,dt);continue}
    const x=w.x,z=w.z
    const input=g.mode==='bot' && w.id==='p2'?botInput(g,dt):inputs[w.id]
    if(w.driving) {
      if(f.dock) updateDock(g,w,dt)
      else drive(g,input,dt)
      moveCargo(g)
      Object.assign(w,{x:f.x,z:f.z,yaw:f.yaw})
    } else if(input) walk(g,w,input,dt)
    if(w.x!==x || w.z!==z) g.lastWork=g.elapsed
  }
  prepareLoading(g)
  for(const w of Object.values(g.workers)) separate(g,w)
  simulateBodies(g,dt)
  if(g.done)return
  if(Object.values(g.workers).some(w=>w.source==='truck') || g.elapsed-(g.lastUnload??-10)<1.5) g.stats.unload+=dt
  if(f.driver && (f.dock || Math.abs(f.speed)>.01)) g.stats.transport+=dt
  if(g.table==='pouring' || (f.driver && f.dock)) g.lastWork=g.elapsed
  if(g.elapsed-(g.lastWork??0)>2) g.stats.idle+=dt
  pour(g,dt)
}

// Cap substep travel to avoid tunnelling even after a stalled render frame.
export function tick(g:Game,inputs:Record<string,Input>,dt:number) {
  if(!Number.isFinite(dt) || !Object.values(g.workers).some(w=>w.active)) return
  while(dt>1e-7 && (!g.done || Object.keys(inputs).length>0)) {
    const delta=Math.min(dt,1/30)
    step(g,inputs,delta)
    dt-=delta
  }
}
