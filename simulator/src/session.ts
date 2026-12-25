import type {Game, Mode, Input} from './model'
import type {Request, Reply} from './network'
import {act,createGame,tick} from './sim/index'

export function read(key:string){
  try{return localStorage.getItem((new URLSearchParams(location.search).has('embed')?'611-proposal.':'')+'vector.'+key) || ''}catch{return ''}
}
export function write(key:string,value:string){
  try{localStorage.setItem((new URLSearchParams(location.search).has('embed')?'611-proposal.':'')+'vector.'+key,value);return true}catch{return false}
}
export type Summary={mode:Mode; elapsed:number; people:number; time:number}
export function historyRows():Summary[]{
  try{return JSON.parse(read('history')||'[]')}catch{return []}
}
export function loadGame(mode:Mode):Game|undefined {
  try{
    const g=JSON.parse(read(mode))
    if(g?.mode===mode && g.workers?.p1 && g.workers?.p2 && g.stats?.cycles && g.pallets && g.fork)return g
  }catch{/* no valid save */}
}
function key(){
  return Array.from(crypto.getRandomValues(new Uint8Array(18)),v=>v.toString(16).padStart(2,'0')).join('')
}
export class Session{
  state:Game
  id='p1'
  room=''
  connected=true
  started=false
  onReset=()=>{}
  onNotice=(s:string)=>{console.log(s)}
  private ws?:WebSocket
  private timer?:number
  private lastInput=0
  private cooldown=0
  private persistError=false
  private recorded=false
  private secret=''
  private lastLocal:'solo'|'bot'='solo'
  constructor(){
    this.lastLocal=read('lastLocal')==='bot'?'bot':'solo'
    this.state=loadGame(this.lastLocal) || createGame(this.lastLocal)
    this.recorded=this.state.done
    this.started=this.state.mode==='bot'
    if(!read(this.lastLocal))this.save()
  }
  resumeRoom(){
    const match=location.hash.match(/^#room=([A-Fa-f0-9]{8})$/)
    if(match)this.connect(match[1].toUpperCase())
    else if(read('mode')==='coop' && read('room'))this.connect(read('room'))
  }
  save(){
    if(this.state.mode==='coop')return
    const ok=write(this.state.mode,JSON.stringify(this.state))
    if(!ok && !this.persistError)this.onNotice('Браузер не смог сохранить смену')
    this.persistError=!ok
  }
  private detach(){
    clearTimeout(this.timer)
    const old=this.ws
    if(old){old.onclose=null;old.onmessage=null;old.close()}
    this.ws=undefined
  }
  local(mode:'solo'|'bot', fresh=false){
    this.save()
    this.detach()
    this.id='p1';this.room=''
    this.connected=true
    this.started=mode==='bot'
    this.state=(!fresh && loadGame(mode)) || createGame(mode)
    this.recorded=this.state.done
    this.lastLocal=mode
    write('mode',mode);write('lastLocal',mode)
    history.replaceState({},'',location.pathname+location.search)
    this.save();this.onReset()
  }
  connect(code:string, retry=false){
    this.save()
    this.detach()
    this.connected=false
    if(!retry)this.secret=(code && read('key.'+code)) || key()
    const ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play')
    let attemptsAllowed=true
    ws.onopen=()=>this.send({type:'join',room:code,key:this.secret})
    ws.onmessage=({data})=>{
      const m:Reply=JSON.parse(data)
      if(m.type==='welcome'){
        this.room=m.room;this.state=m.state;this.id=m.id
        this.connected=true;this.recorded=this.state.done;this.started=true
        write('room',m.room);write('key.'+m.room,this.secret);write('mode','coop')
        history.replaceState({},'','#room='+m.room)
        this.onReset()
        this.onNotice('Смена '+m.room+' · Работник '+m.id.slice(1))
      }else if(m.type==='state'){
        this.state=m.state
      }else if(m.type==='error'){
        attemptsAllowed=false
        this.local(this.lastLocal)
        this.onNotice(m.text)
      }else this.onNotice(m.text)
    }
    ws.onclose=()=>{
      if(!attemptsAllowed)return
      this.connected=false
      this.timer=window.setTimeout(()=>this.connect(code || this.room,true),1800)
    }
  }
  private send(m:Request){
    if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify(m))
  }
  action(action:string){
    if(!this.connected)return
    this.started=true
    if(this.room){this.send({type:'act',action});return}
    const msg=act(this.state,this.id,action)
    if(msg)this.onNotice(msg)
    this.save()
  }
  step(dt:number,input:Input,paused:boolean){
    if(!this.connected)return
    if(this.room){
      this.lastInput+=dt
      if(this.lastInput>=1/30){
        this.lastInput%=1/30
        this.send({type:'input',input})
      }
    }else if(!paused){
      if(input.forward || input.right || input.lift)this.started=true
      if(this.started){
        for(let t=dt;t>0;t-=1/60)tick(this.state,{p1:input},Math.min(1/60,t))
        this.cooldown-=dt
        if(this.cooldown<=0){this.cooldown=1;this.save()}
      }else this.state.workers.p1.yaw=input.yaw
    }
    if(!this.recorded && this.state.done){
      this.recorded=true;this.save()
      const {mode,elapsed,workers}=this.state
      const people=Object.values(workers).reduce((sum,p)=>sum+p.seconds,0)
      write('history',JSON.stringify([...historyRows(),{mode,elapsed,people,time:Date.now()}]))
    }
  }
}
