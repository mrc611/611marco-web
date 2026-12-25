import type { Game, Option, Point, Worker } from '../model'
import { sites } from '../model'
import { CAPACITY, deliveries, inReach, pallet } from './logistics'
import type { Job } from './logistics'
import { distance } from './physics'

export interface Task extends Option {
  target:Point
  title:string
  detail:string
  job?:Job
}
const task=(action:string,label:string,target:Point,title:string,detail:string):Task=>({action,label,target,title,detail})
const maintenance=()=>task('restock','Пополнить запасы',sites.service,'Пополните расходники','Подойдите к шкафу в зоне обслуживания')
export const stockLevels={bags:5,liners:5,cords:5,blades:8}
function prepare(g:Game,workers:Worker[]):Task|undefined {
  const {supplies,stage,table}=g
  if(stage==='empty' && !workers.some(w=>w.held==='bag')) return supplies.bags ?
    task('bag','Взять биг-бэг',sites.supplies,'Возьмите пустой биг-бэг','Стеллаж с расходниками справа от линии') : maintenance()
  if(stage==='hung') return task('fix','Зафиксировать петли',sites.rig,'Закрепите биг-бэг','Зафиксируйте все петли на раме')
  if(stage==='fixed' && !workers.some(w=>w.held==='liner')) return supplies.liners ?
    task('liner','Взять плёнку',sites.supplies,'Возьмите плёнку','На стеллаже с расходниками') : maintenance()
  if(stage==='lined') {
    if(table==='sack') return g.blade ?
      task('cut','Вскрыть мешок',sites.table,'Вскройте мешок','Разрежьте верхний шов канцелярским ножом') :
      supplies.blades ? task('blade','Заменить лезвие',sites.table,'Лезвие сломано','Установите сменное лезвие') : maintenance()
    if(table==='cut') return task('pour','Пересыпать 25 кг',sites.table,'Пересыпьте коагулянт','Поднесите открытый мешок к горловине')
    if(table==='empty' && !workers.some(w=>w.source==='line') && !g.loose?.some(p=>p.source==='line') && pallet(g,'line')?.count)
      return task('sack','Взять мешок с палеты',sites.line,'Возьмите мешок с палеты','На линии осталось '+pallet(g,'line')!.count+' шт.')
  }
  if(stage==='full') return task('gather','Собрать плёнку',sites.rig,'Соберите плёнку','Биг-бэг наполнен · 975 кг')
  if(stage==='gathered') return task('close','Закрыть верх',sites.rig,'Закройте биг-бэг','Сложите верхнюю часть оболочки')
  if(stage==='closed' && !workers.some(w=>w.held==='cord')) return supplies.cords ?
    task('cord','Взять шнурок',sites.supplies,'Возьмите шнурок','На стеллаже с расходниками') : maintenance()
  if(stage==='tied') return task('release','Снять с рамы',sites.rig,'Освободите установку','Отсоедините стропы для перевозки')
}

function drivingTask(job:Job):Task {
  const title={
    loading:'Заберите палету',reserve:job.action==='pick'?'Заберите сырьё':'Доставьте в резерв',
    line:'Доставьте на линию',rig:'Заберите биг-бэг',warehouse:'Доставьте на склад',
  }[job.site]
  return {...task(job.action,job.label,job.target,title,'Направьте вилы к метке и замедлитесь'),job}
}

export function tasks(g:Game,w:Worker):Task[] {
  if(w.fall || !w.active) return []
  const f=g.fork
  const auto=g.mode==='bot' && w.id==='p2'
  if(w.held==='sack'){
    const ways:Task[]=[]
    if(!auto || w.source==='truck') {
      const loading=pallet(g,'loading')
      if(w.source==='truck' && loading && loading.count<CAPACITY)
        ways.push(task('stack','Уложить на палету',sites.loading,'',''))
    }
    if((w.source==='line'||!auto) && g.table==='empty' && g.stage==='lined')
      ways.push(task('place','Положить на стол',sites.table,'',''))
    return ways
  }
  if(w.held==='bag') return [task('hang','Расправить биг-бэг',sites.rig,'Расправьте биг-бэг','Разверните оболочку в раме')]
  if(w.held==='liner') return [task('line','Установить плёнку',sites.rig,'Установите плёнку','Расправьте внутренний вкладыш')]
  if(w.held==='cord') return [task('tie','Завязать шнурок',sites.rig,'Завяжите шнурок','Стяните горловину биг-бэга')]
  const jobs=deliveries(g)
  if(w.driving) return jobs.map(drivingTask)
  const workers=Object.values(g.workers)
  const line=pallet(g,'line'),loading=pallet(g,'loading')
  const enter=task('enter','Сесть в погрузчик',f,'Сядьте в погрузчик',f.cargo?'Продолжите перевозку':g.stage==='ready'?'Перевезите биг-бэг на склад':'Перевезите сырьё на линию')
  const logistics=!f.driver && (!!jobs.length || !!f.dock)
  const list:Task[]=[]
  const loose=g.loose?.filter(p=>p.kind==='sack')??[]
  const recoverable=loose.sort((a,b)=>distance(a,w)-distance(b,w))[0]
  if(recoverable)list.push(task('recover','Поднять мешок',recoverable,'',''))
  const prep=(!auto || line || g.stage!=='empty') ? prepare(g,workers):undefined
  if(logistics && (!line || g.stage==='ready' || g.stage==='transit')) list.push(enter)
  if(prep) list.push(prep)
  if(loading && g.stock>0 && loading.count+loose.filter(p=>p.source==='truck').length+workers.filter(p=>p.source==='truck').length<CAPACITY) {
    if(g.open) list.push(task('take','Взять мешок · 25 кг',sites.truck,'Возьмите мешок из фуры','Перенесите на палету справа от фуры'))
    else list.push(task('open','Открыть контейнер',sites.truck,'Откройте контейнер','Подойдите к задним дверям фуры'))
  }
  if(!auto && g.open)list.push(task('shut','Закрыть двери',sites.truck,'',''))
  if(logistics && !list.includes(enter)) list.push(enter)
  // A free cab and service cabinet are also accessible off the suggested route.
  if(!f.driver && !list.includes(enter)) list.push({...enter,detail:'Кабина свободна'})
  if(Object.keys(stockLevels).some(k=>g.supplies[k as keyof typeof stockLevels] < stockLevels[k as keyof typeof stockLevels])
      && prep?.action!=='restock') list.push(maintenance())
  return list
}

export function nearby(g:Game,w:Worker,t:Task) {
  if(t.action==='recover')return distance(w,t.target)<1.82
  if(t.job) return inReach(g,t.job)
  if(t.target===sites.truck && w.z<-6.1) return false
  const reach=t.action==='enter'?2.3:t.target===sites.truck || t.target===sites.loading?2.25:1.97
  return distance(w,t.target)<=reach
}
export function options(g:Game,id:string):Option[] {
  const w=g.workers[id]
  return w?.active ? tasks(g,w).filter(t=>nearby(g,w,t)).map(({action,label})=>({action,label})) : []
}
