import {ico} from './icons'

import type {Session} from './session'
import {read} from './session'
import {drawMap,waypoint,onMap} from './map'
import {panel,type Panel} from './panels'

export const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const set=(id:string,value:string|number)=>{if($(id).textContent!==String(value))$(id).textContent=String(value)}
const visible=(id:string,v:boolean)=>{if($(id).hidden===v)$(id).hidden=!v}
const base=`
<div id="shade"></div><div id="dust"></div>
<button data-cmd="menu" class="plate pause" aria-label="Меню">${ico('pause')}</button>
<div id="actions">
  <button id="primary" data-hold="KeyE" aria-label="Действие">${ico('hand')}</button>
  <button id="second" data-hold="KeyQ" aria-label="Второе действие">${ico('plus')}</button>
  <button id="release" data-cmd="releaseItem" aria-label="Отпустить">${ico('bottom')}</button>
</div>
<div id="driver" hidden><div class="drivebtns">
  <button class="plate" data-hold="ArrowUp" aria-label="Вилы вверх">${ico('up')}</button>
  <button class="plate" data-hold="ArrowDown" aria-label="Вилы вниз">${ico('bottom')}</button>
  <button class="plate" data-hold="Space" aria-label="Тормоз">${ico('brake')}</button>
  <button class="plate" data-cmd="camera" aria-label="Камера">${ico('camera')}</button>
  <button class="plate" data-cmd="exit" aria-label="Выйти">${ico('exit')}</button>
</div></div>
<div id="stick"><i></i></div><div id="message" role="status" hidden></div>
<div id="offline" hidden>Подключение… <button data-cmd="cancel">В одиночную игру</button></div>
<div id="overlay" hidden></div>`
export class Hud{
  page?:Panel
  pin=-1
  onModal=()=>{}
  changeCamera=()=>{}
  private lastUpdate=0
  private noticed=0
  constructor(private s:Session){
    $('ui').innerHTML=base
    s.onNotice=text=>{if(s.room || text.includes('комнат') || text.includes('сохран') || text.includes('места в смене'))this.notice(text)}
    $('ui').addEventListener('click',e=>{
      const target=e.target as HTMLElement
      if(target.id==='overlay')this.open()
      if(target.id==='fullmap')this.choose(onMap(s.state,e,target as HTMLCanvasElement))
      const btn=target.closest<HTMLButtonElement>('[data-cmd]')
      if(btn){btn.blur();this.command(btn.dataset.cmd!)}
    })
    $('ui').addEventListener('submit',e=>{
      e.preventDefault()
      const code=$<HTMLInputElement>('code').value.toUpperCase()
      if(/^[0-9A-F]{8}$/.test(code)){
        this.open();s.connect(code)
      }
    })
  }
  reset(){
    this.pin=-1;this.open()
  }
  open(page?:Panel){
    if(page && this.page===page)page=undefined
    this.page=page
    this.onModal()
    visible('overlay',!!page)
    document.body.classList.toggle('modal',!!page)
    if(page){
      if(document.pointerLockElement)document.exitPointerLock()
      $('overlay').innerHTML=panel(this.s,page,this.pin)
      this.lastUpdate=0
    }else $('overlay').replaceChildren()
  }
  notice(text:string){
    set('message',text);visible('message',true)
    clearTimeout(this.noticed)
    this.noticed=window.setTimeout(()=>visible('message',false),2550)
  }
  choose(i:number){
    this.pin=i;this.lastUpdate=0
    if(this.page==='map')this.page=undefined
    this.open('map')
  }
  command(c:string){
    const s=this.s
    if(c==='close')return this.open()
    if(c==='cancel'){s.local('solo');return}
    if(c.startsWith('pin'))return this.choose(+c.slice(3))
    if(c==='camera')return this.changeCamera()
    if(c==='copy'){
      const fallback=()=>this.notice('Код для входа · '+s.room)
      if(!navigator.clipboard)return fallback()
      navigator.clipboard.writeText(s.room).then(()=>this.notice('Код комнаты скопирован'),fallback)
      return
    }
    if(c==='mode-solo'||c==='mode-bot'||c==='restart'){
      const m=c==='restart'?s.state.mode:c.slice(5)
      if(m==='solo'||m==='bot')s.local(m,c==='restart')
      return
    }
    if(c==='create'||c==='reconnect'){this.open();s.connect(c==='create'?'':read('room'));return}
    if(['releaseItem','mask','wipe','blade','exit'].includes(c)||c.startsWith('speed')){
      s.action(c)
      if(this.page)this.open()
      return
    }
    this.open(c as Panel)
  }
  update(yaw:number,now:number){
    if(now-this.lastUpdate<60)return
    this.lastUpdate=now
    const s=this.s,g=s.state,w=g.workers[s.id]
    visible('offline',!s.connected)
    if(this.page==='map')drawMap($('fullmap'),g,s.id,waypoint(g,this.pin),yaw,true)
    document.body.classList.toggle('masked',w.mask)
    $('dust').style.opacity=String(w.dirt*.92)
    document.body.classList.toggle('driving',w.driving)
    visible('driver',w.driving)
    visible('release',!!w.held)
  }
}
