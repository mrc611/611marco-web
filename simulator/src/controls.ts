import type {Session} from './session'
import {$,type Hud} from './hud'
import {options} from './sim/index'
import type {Input} from './model'

const touch=matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints>0 && !matchMedia('(hover:hover)').matches)
const clamp=(a:number,v:number)=>Math.max(-v,Math.min(a,v))
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))
export class Controls {
  keys=new Set<string>()
  yaw=0
  pitch=-.044
  external=false
  private wasDriving=false
  private joystick={x:0,y:0}
  private repeats=0
  private prevAction=''
  private lastEscape=0
  private drag?:{id:number;x:number;y:number}
  private viewed=false
  constructor(private s:Session,private hud:Hud,private canvas:HTMLCanvasElement){
    this.sync()
    hud.onModal=()=>this.clear()
    hud.changeCamera=()=>{this.external=!this.external;this.resetCamera()}
    document.body.classList.toggle('touch',touch)
    addEventListener('keydown',e=>{
      if(e.code==='Escape'){
        if(document.pointerLockElement || performance.now()-this.lastEscape<180)return
        return hud.page?hud.open():hud.open('menu')
      }
      if(e.target instanceof HTMLInputElement)return
      if(e.code==='Tab')e.preventDefault()
      if(e.repeat)return
      if(e.code==='KeyM')return hud.open('map')
      if(e.code==='KeyI')return hud.open('inventory')
      if(e.code==='Tab')return hud.open('report')
      if(e.code==='KeyH')return hud.open('help')
      if(hud.page)return
      const shortcuts:Record<string,string>={KeyG:'releaseItem',KeyR:'mask',KeyT:'wipe',KeyB:'blade',KeyF:'exit',KeyC:'camera'}
      if(shortcuts[e.code])return hud.command(shortcuts[e.code])
      if(e.code==='Space' || e.code.startsWith('Arrow'))e.preventDefault()
      this.start(e.code)
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('blur',()=>{this.clear();s.save()})
    addEventListener('pagehide',()=>s.save())
    document.addEventListener('pointerlockchange',()=>{
      if(!document.pointerLockElement){
        this.lastEscape=performance.now()
        if(!hud.page&&!document.hidden)hud.open('menu')
      }
    })
    canvas.addEventListener('pointerdown',e=>{
      if(hud.page)return
      if(document.pointerLockElement){if(e.button===0)this.start('KeyE');return}
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY}
      canvas.setPointerCapture(e.pointerId)
      if(e.pointerType==='mouse' && canvas.requestPointerLock){
        try{canvas.requestPointerLock()?.catch(()=>{})}catch{/* drag fallback */}
      }
    })
    document.addEventListener('mousemove',e=>{
      if(document.pointerLockElement===canvas&&!hud.page)this.look(e.movementX*.0024,e.movementY*.0024)
    })
    canvas.addEventListener('pointermove',e=>{
      if(document.pointerLockElement || !this.drag || e.pointerId!==this.drag.id)return
      const amount=e.pointerType==='touch'?3.3/Math.min(innerWidth,innerHeight):.0045
      this.look((e.clientX-this.drag.x)*amount,(e.clientY-this.drag.y)*amount)
      this.drag.x=e.clientX;this.drag.y=e.clientY
    })
    const stop=(e:PointerEvent)=>{
      if(this.drag?.id===e.pointerId)this.drag=undefined
      if(e.pointerType==='mouse'&&document.pointerLockElement)this.keys.delete('KeyE')
    }
    addEventListener('pointerup',stop);addEventListener('pointercancel',stop)
    document.querySelectorAll<HTMLElement>('[data-hold]').forEach(b=>{
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.start(b.dataset.hold!)}
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>this.keys.delete(b.dataset.hold!)
    })
    const stick=$('stick')
    const move=(e:PointerEvent)=>{
      if(!stick.hasPointerCapture(e.pointerId))return
      const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
      const m=Math.max(r.width*.33,Math.hypot(x,y))
      this.joystick={x:x/m,y:y/m}
      stick.firstElementChild!.setAttribute('style','transform: translate('+x/m*r.width*.31+'px,'+y/m*r.width*.31+'px)')
    }
    stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
    stick.onpointermove=move
    stick.onlostpointercapture=()=>this.resetStick()
  }
  get worker(){return this.s.state.workers[this.s.id]}
  get angle(){return this.worker.driving?this.worker.yaw+this.yaw:this.yaw}
  private resetStick(){
    this.joystick={x:0,y:0}
    $('stick').firstElementChild!.removeAttribute('style')
  }
  private resetCamera(){
    this.wasDriving=this.worker.driving
    this.yaw=this.wasDriving?0:(innerWidth<innerHeight && !this.s.state.elapsed ? .445 : this.worker.yaw)
    this.pitch=this.wasDriving?(this.external?-.43:-.157):-.044
  }
  sync(){
    this.clear();this.resetCamera()
  }
  clear(){this.keys.clear();this.resetStick();this.drag=undefined;this.prevAction=''}
  private look(x:number,y:number){
    this.yaw=wrap(this.yaw-x)
    this.pitch=clamp(this.pitch-y,1.36)
    if(!this.viewed){this.viewed=true;document.body.classList.add('looked')}
  }
  private interact(index:number,repeating=false){
    const opt=options(this.s.state,this.s.id)[index]
    if(!opt || this.worker.fall){this.prevAction='';return}
    if(repeating && !['take','stack','cut','sack','place','pour'].includes(opt.action))return
    if(repeating && this.s.room && this.prevAction===opt.action)return
    this.prevAction=opt.action
    this.s.action(opt.action)
    this.repeats=performance.now()+420
  }
  private start(key:string){
    this.keys.add(key)
    if(key==='KeyE'||key==='KeyQ')this.interact(key==='KeyE'?0:1)
  }
  getInput(dt:number):Input{
    if(this.worker.driving!==this.wasDriving)this.resetCamera()
    const pressed=(k:string)=>+this.keys.has(k)
    const up=pressed('ArrowUp')-pressed('ArrowDown')
    if(!this.hud.page){
      this.yaw=wrap(this.yaw+dt*1.94*(pressed('ArrowLeft')-pressed('ArrowRight')))
      if(!this.worker.driving)this.pitch=clamp(this.pitch+dt*up*1.22,1.36)
      if(pressed('KeyE')&&performance.now()>this.repeats)this.interact(0,true)
    }
    return {forward:clamp(pressed('KeyW')-pressed('KeyS')-this.joystick.y,1),
      right:clamp(pressed('KeyD')-pressed('KeyA')+this.joystick.x,1),
      sprint:!!(pressed('ShiftLeft')||pressed('ShiftRight')),yaw:this.angle,
      lift:this.worker.driving?up:0, brake:this.keys.has('Space')}
  }
}
