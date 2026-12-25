import {release} from './bodies'
import type { Game, Worker } from '../model'
import { sites } from '../model'
import { distance, parkWorker } from './physics'
import { CAPACITY, pallet, serial, startDock } from './logistics'
import { tasks, nearby, stockLevels } from './tasks'

function clear(w:Worker) {
  w.held=null
  w.heldId=null
  delete w.source
}
function exit(g:Game,w:Worker) {
  w.driving=false
  g.fork.driver=null
  g.fork.speed=0
  parkWorker(g,w)
}
export function leave(g:Game,id:string) {
  const w=g.workers[id]
  if (!w?.active) return
  if(w.driving) exit(g,w)
  if(w.held==='sack') {
    // A carried sack always returns to where it came from so the 780-bag
    // balance survives disconnects, even if a legacy save lacks its source.
    const line=w.source==='line'?pallet(g,'line'):undefined
    if(line) {
      line.count++
      ;(line.sacks??=[]).push(w.heldId!)
    } else g.stock++
  } else if(w.held==='bag') g.supplies.bags++
  else if(w.held==='liner') g.supplies.liners++
  else if(w.held==='cord') g.supplies.cords++
  clear(w)
  w.active=false
}

// Every mutation is revalidated against the current shared state, even when two
// clients submit commands from the same snapshot in the same simulation step.
export function act(g:Game,id:string,action:string):string {
  const w=g.workers[id]
  if(!w?.active || w.fall) return ''
  if(action==='releaseItem'){
    if(w.held==='sack')release(g,w)
    else if(w.held){
      g.supplies[w.held==='bag'?'bags':w.held==='liner'?'liners':'cords']++
      clear(w)
    }
    return ''
  }
  if(action==='mask') {
    w.mask=!w.mask
    return w.mask?'Респиратор надет':'Респиратор снят'
  }
  if(action==='wipe') {
    w.dirt=0
    return 'Стекло очищено'
  }
  if(g.mode==='bot' && (action==='speed1'||action==='speed2'||action==='speed3')) {
    g.botSpeed=Number(action[5]) as 1|2|3
    return ['','Бот · медленный','Бот · стандартный','Бот · быстрый'][g.botSpeed]
  }
  if(action==='exit') {
    if(!w.driving) return ''
    if(g.fork.dock) return 'Дождитесь остановки вил'
    if(Math.abs(g.fork.speed)>.6) return 'Сначала остановитесь'
    exit(g,w)
    return ''
  }
  if(action==='blade') {
    if(g.blade) return 'Лезвие исправно'
    if(!g.supplies.blades) return 'Пополните запас лезвий'
    if(w.driving || w.held) return 'Освободите руки'
    g.supplies.blades--
    g.stats.blades++
    g.blade=15+(g.stats.blades*13)%10
    g.lastWork=g.elapsed
    return 'Лезвие заменено'
  }
  const t=tasks(g,w).find(item=>item.action===action && nearby(g,w,item))
  if(!t) return 'Действие недоступно'
  g.lastWork=g.elapsed
  const loading=pallet(g,'loading'),line=pallet(g,'line')
  switch(action) {
    case 'recover': {
      const i=g.loose!.findIndex(p=>p===t.target)
      if(i<0)return ''
      const [item]=g.loose!.splice(i,1)
      w.heldId=item.id;w.source=item.source;w.held='sack'
      g.physicsVersion=(g.physicsVersion||0)+1
      break
    }
    case 'shut': g.open=false;break
    case 'open': g.open=true; g.lastUnload=g.elapsed; break
    case 'take':
      g.stock--
      g.lastUnload=g.elapsed
      w.held='sack'
      w.heldId=serial(g,'S')
      w.source='truck'
      break
    case 'stack':
      if(!loading || loading.count>=CAPACITY) return 'Палета занята'
      ;(loading.sacks??=[]).push(w.heldId!)
      loading.count++
      w.moved++
      g.lastUnload=g.elapsed
      clear(w)
      if(loading.count===CAPACITY) {
        g.stats.pallets++
        return 'Палета готова · 975 кг'
      }
      break
    case 'enter':
      w.vx=w.vz=0;w.driving=true
      g.fork.driver=w.id
      Object.assign(w,{x:g.fork.x,z:g.fork.z,yaw:g.fork.yaw})
      break
    case 'pick': case 'drop': startDock(g,t.job!); break
    case 'bag': case 'liner': case 'cord':
      g.supplies[action==='bag'?'bags':action==='liner'?'liners':'cords']--
      w.held=action
      w.heldId=serial(g,action)
      break
    case 'hang': g.stage='hung'; g.stats.bags++; clear(w); break
    case 'fix': g.stage='fixed'; break
    case 'line': g.stage='lined'; g.stats.liners++; clear(w); break
    case 'sack':
      line!.count--
      w.source='line'
      w.held='sack'
      w.heldId=line!.sacks?.pop()??serial(g,'S')
      break
    case 'place':
      g.table='sack';g.tableId=w.heldId!;clear(w)
      if(line && !line.count && !g.loose?.some(p=>p.source==='line') &&
        !Object.values(g.workers).some(p=>p.source==='line'))g.pallets=g.pallets.filter(p=>p!==line)
      break
    case 'cut': g.table='cut'; g.blade--; break
    case 'pour': g.table='pouring'; g.pourBy=id; g.pour=0; break
    case 'gather': g.stage='gathered'; break
    case 'close': g.stage='closed'; break
    case 'tie': g.stage='tied'; g.stats.cords++; clear(w); break
    case 'release': g.stage='ready'; break
    case 'restock':
      Object.assign(g.supplies,stockLevels)
      // Supplies already checked out occupy a place in the cabinet's quota.
      for(const p of Object.values(g.workers)) {
        if(p.held==='bag') g.supplies.bags--
        if(p.held==='liner') g.supplies.liners--
        if(p.held==='cord') g.supplies.cords--
      }
      return 'Запасы пополнены'
  }
  return ''
}

export function pour(g:Game,dt:number) {
  if(g.table!=='pouring') return
  g.pour+=dt/1.25
  for(const w of Object.values(g.workers)) {
    if(w.active && distance(w,sites.table)<3.8) w.dirt=Math.min(1,w.dirt+dt*(w.mask?.020:.049))
  }
  if(g.pour>=1) {
    g.table='empty'
    g.pour=0
    g.workers[g.pourBy!].poured++
    delete g.pourBy
    delete g.tableId
    g.filled++
    if(g.filled===CAPACITY) g.stage='full'
  }
}
