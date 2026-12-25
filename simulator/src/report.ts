import type {Game} from './model'
import {duration,fmt,ico,modes} from './icons'
import {historyRows} from './session'
const hour=(n:number)=>(n/3600).toLocaleString('ru-RU',{maximumFractionDigits:2,minimumFractionDigits:2})
export function rows(items:[string,string|number][]){
  return items.map(([k,v])=>'<div class="info"><span>'+k+'</span><b>'+v+'</b></div>').join('')
}
export function report(g:Game){
  const workers=Object.values(g.workers).filter(w=>w.active || w.seconds>0)
  const hours=workers.reduce((sum,w)=>sum+w.seconds,0)
  const st=g.stats,n=g.stored.length
  const speed=g.elapsed?n*975*3600/g.elapsed:0
  const max=Math.max(...st.cycles,1)
  const best=new Map<string,number>()
  for(const s of historyRows())if(!best.has(s.mode)||best.get(s.mode)!>s.elapsed)best.set(s.mode,s.elapsed)
  return `<div class="summary"><div>Склад<b>${n} / 20</b></div><div>Готово<b>${fmt(n*975)} кг</b></div><div>Производительность<b>${fmt(Math.round(speed))} кг/ч</b></div></div>
    ${rows([['Длительность смены',duration(g.elapsed)],['Разгрузка',duration(st.unload)],['Собрано палет',st.pallets],
      ['Рейсы погрузчика',st.trips],['Время перевозок',duration(st.transport)],['Простой',duration(st.idle)],
      ['Трудозатраты, чел.·ч',hour(workers.filter(w=>g.mode!=='bot'||w.id!=='p2').reduce((a,w)=>a+w.seconds,0))],
      ['Выпуск за час работы команды',hours?fmt(Math.round(n*975*3600/hours))+' кг/раб.·ч':'—'],
      ['Загрузка склада',n*5+' %']])}
    <h3>Работники</h3>
    ${workers.map(w=>`<article class="worker"><strong>${ico(w.id==='p2' && g.mode==='bot'?'bot':'solo')}${w.id==='p2' && g.mode==='bot'?'Бот':'Работник '+w.id.slice(1)} <small>${duration(w.seconds)}</small></strong>
    ${rows([['Уложено на палеты',w.moved],['Пересыпано',w.poured+' × 25 кг'],['Рейсы',w.trips],['Темп фасовки',w.seconds?fmt(Math.round(w.poured*25*3600/w.seconds))+' кг/ч':'—']])}</article>`).join('')}
    <h3>Расход материалов</h3>
    ${rows([['Коагулянт',fmt(workers.reduce((a,w)=>a+w.poured,0)*25)+' кг'],['Биг-бэги',st.bags],['Вкладыши',st.liners],['Шнурки',st.cords],['Заменено лезвий',st.blades]])}
    ${n?`<h3>Время по циклам</h3>${st.cycles.map((t,i)=>`<div class="cycle"><span>№ ${i+1}</span><div><i style="width:${t/max*100}%"></i></div><b>${duration(t)}</b></div>`).join('')}` : ''}
    <h3>Лучшее время на 19 500 кг</h3>
    ${rows(Object.entries(modes).map(([k,v])=>[v,best.has(k)?duration(best.get(k)!):'Нет завершённых смен']))}
  `
}
