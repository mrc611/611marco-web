import type {Session} from './session'
import {loadGame,read} from './session'
import type {Mode} from './model'
import {duration,ico,modes,type Icon} from './icons'
import {report,rows} from './report'
import {places} from './map'

export const titles={menu:'Меню смены',inventory:'Оборудование и запасы',map:'Карта ангара',report:'Отчёт о смене',help:'Управление',new:'Начать заново?',coop:'Совместная смена'}
export type Panel=keyof typeof titles
function btn(cmd:string,icon:Icon,title:string,info='',cls=''){
  return `<button class="rowbtn ${cls}" data-cmd="${cmd}">${ico(icon)}<span>${title}${info?'<small>'+info+'</small>':''}</span>${ico('right')}</button>`
}
export function panel(s:Session,panel:Panel,pin:number){
  const g=s.state,w=g.workers[s.id],f=g.fork
  const speed=['Медленно','Стандарт','Быстро']
  const invite=`<h3>Код комнаты</h3><button class="invite" data-cmd="copy">${s.room} ${ico('copy')}</button><p>Передайте код второму игроку на этом же сервере. ${g.workers.p2.active && g.workers.p1.active?'Оба работника в сети.':'Ожидаем напарника.'} Смена продолжается, пока открыто меню.</p>`
  let content=''
  switch(panel){
    case 'menu':{
      const mode=(m:Mode,desc:string)=>{
        const save=loadGame(m)
        const current=g.mode===m
        return btn(m==='coop'?'coop':'mode-'+m,m,modes[m],current?'Текущая смена · '+duration(g.elapsed):save?'Продолжить · '+save.stored.length+' / 20 · '+duration(save.elapsed):desc,current?'current':'')
      }
      content=`${s.room?invite:''}
        ${!g.done?btn('close','play','Вернуться в ангар','','accent'):btn('report','report','Итоги смены','','accent')}
        <h3>Режим игры</h3>
        ${mode('solo','Выполнить план самостоятельно')}${mode('bot','Напарник займётся свободными задачами')}
        ${g.mode==='bot'?'<div class="speeds">'+speed.map((v,i)=>'<button data-cmd="speed'+(i+1)+'" class="'+(g.botSpeed===i+1?'chosen':'')+'">'+v+'</button>').join('')+'</div>':''}
        ${mode('coop','Создать комнату или войти по коду')}
        <h3>Смена</h3>
        ${btn('report','report','Отчёт и статистика')}${btn('inventory','open','Оборудование и запасы')}${btn('map','map','Карта ангара')}${btn('help','help','Управление')}
        ${g.mode!=='coop'?btn('new','reset','Начать заново'):''}
        <p>Прогресс сохраняется автоматически ${g.mode==='coop'?'на сервере':'в этом браузере'}.</p>`
      break
    }
    case 'coop':
      content=`${s.room?invite:''}
        ${read('room') && !s.room?btn('reconnect','play','Продолжить совместную смену'):''}
        ${btn('create','plus','Создать комнату','Два места, общий склад и один погрузчик','accent')}
        <h3>Войти по коду</h3><form id="join"><input id="code" type="text" required maxlength="8" pattern="[0-9a-fA-F]{8}" autocomplete="off" placeholder="8 символов" aria-label="Код комнаты"><button>Войти</button></form>
        <p>Код действует на сервере, где была создана комната. Возвращайтесь с того же устройства и в том же браузере.</p>`
      break
    case 'new':
      content=`<p>Прогресс режима «${modes[g.mode]}» будет заменён новой сменой. Результаты завершённых смен останутся в отчёте.</p>
        ${btn('menu','x','Отмена')}${btn('restart','reset','Начать заново','','accent')}`
      break
    case 'map':
      content=`<canvas id="fullmap" width="840" height="840"></canvas>
        <div class="places">${places.map(([title],i)=>`<button data-cmd="pin${i}" class="${pin===i?'chosen':''}"><b>${i+1}</b>${title}</button>`).join('')}</div>
        ${btn('pin-1','target','Снять выделение')}`
      break
    case 'inventory':
      content=`<h3>Экипировка</h3>${btn('mask','mask',w.mask?'Снять респиратор':'Надеть респиратор','Пыль на стекле · '+Math.round(w.dirt*100)+' %')}
        ${btn('wipe','wind','Протереть стекло')}${btn('blade','knife','Заменить лезвие',g.blade?'Осталось разрезов · '+g.blade:'Лезвие сломано')}
        <h3>Запасы</h3>${rows([['Мешки в фуре',g.stock],['Палета разгрузки',(g.pallets.find(p=>p.place==='loading')?.count??0)+' / 39'],['Сырьё на линии',(g.pallets.find(p=>p.place==='line')?.count??0)+' меш.'],['Биг-бэги',g.supplies.bags],['Плёнка',g.supplies.liners],['Шнурки',g.supplies.cords],['Запасные лезвия',g.supplies.blades]])}
        <h3>Погрузчик</h3>${rows([['Кабина',f.driver?'Работник '+f.driver.slice(1):'Свободна'],['Груз',f.cargo==='big'?'Биг-бэг':f.cargo?'Палета':'Без груза'],['Вилы',Math.round(f.lift*100)+' см']])}
        ${btn('pin7','location','Зона обслуживания на карте','Здесь можно пополнить расходники')}`
      break
    case 'help':
      content=`<p>Свободный режим</p>
      <h3>В ангаре</h3>${rows([['Движение и бег','W A S D · Shift'],['Обзор','Клик и мышь / стрелки'],['Действие · можно удерживать','E'],['Второе действие','Q'],['Отпустить предмет','G'],['Респиратор / протирка','R / T'],['Сменить лезвие','B'],['Запасы / карта / отчёт','I / M / Tab'],['Освободить курсор / меню','Esc']])}
      <h3>Погрузчик</h3>${rows([['Вперёд / назад','W / S'],['Руль','A / D'],['Тормоз','Пробел'],['Вилы вверх / вниз','↑ / ↓'],['Погрузка или выгрузка','E'],['Сменить камеру / выйти','C / F']])}
      <p></p>
      <h3>Сенсорный экран</h3><p>Ведите левый джойстик для движения и проводите по правой части экрана для обзора. </p>`
      break
    case 'report':content=report(g);break
  }
  return `<div class="dialog" role="dialog" aria-modal="true" aria-label="${titles[panel]}">
    <header><div><small>${ico('stripes')} ВЕКТОР &nbsp; / &nbsp; АНГАР 01</small><h2>${panel==='report' && g.done?'Склад заполнен':titles[panel]}</h2></div><button data-cmd="close" aria-label="Закрыть">${ico('x')}</button></header>
    <section>${content}</section>
    ${panel!=='menu'?'<footer><button data-cmd="menu">Меню смены</button><button data-cmd="close">В ангар</button></footer>':''}
  </div>`
}
