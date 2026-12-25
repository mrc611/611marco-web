import {sites,slot,type Point,type Game} from './model'
export const places=[
  ['Фура',sites.truck],['Палета',sites.loading],['Резерв',sites.reserve],
  ['Сырьё',sites.line],['Стол',sites.table],['Биг-бэг',sites.rig],
  ['Расходники',sites.supplies],['Сервис',sites.service],['Склад',slot(0)],
  ['Погрузчик',{x:0,z:0}]
] as const
export function waypoint(g:Game,i:number):Point|undefined{
  return i===8?slot(Math.min(g.stored.length,19)):i===9?g.fork:places[i]?.[1]
}
export function onMap(g:Game,e:MouseEvent,canvas:HTMLCanvasElement){
  const b=canvas.getBoundingClientRect()
  const x=((e.clientX-b.left)/b.width-.5)*38,z=((e.clientY-b.top)/b.height-.5)*38
  let best=2.8,chosen=-1
  places.forEach((_,i)=>{
    const p=waypoint(g,i)!
    const d=Math.hypot(p.x-x,p.z-z)
    if(d<best){chosen=i;best=d}
  })
  return chosen
}
export function drawMap(canvas:HTMLCanvasElement,g:Game,id:string,goal:Point|undefined,yaw:number,large=false){
  const ctx=canvas.getContext('2d')!
  const width=canvas.width,h=canvas.height
  const worker=g.workers[id]
  const zoom=large?width/38:width/34
  const center=large?{x:0,z:0}:{x:Math.max(-2,Math.min(2,worker.x)),z:Math.max(-7,Math.min(6,worker.z-1.9))}
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,width,h)
  ctx.setTransform(zoom,0,0,zoom,width/2-center.x*zoom,h/2-center.z*zoom)
  const rect=(x:number,z:number,w:number,d:number,fill:string,stroke?:string)=>{
    ctx.fillStyle=fill;ctx.fillRect(x-w/2,z-d/2,w,d)
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.115;ctx.strokeRect(x-w/2,z-d/2,w,d)}
  }
  rect(0,0,36,36,'#283035','#808d91')
  for(let i=-16;i<=16;i+=2){
    rect(0,i,36,.04,'#414a4f');rect(i,0,.04,36,'#414a4f')
  }
  for(let i=-15;i<=15;i+=5)for(const x of [-17.2,17.2])rect(x,i,1.3,4,'#526067')
  for(let i=-16;i<=15;i+=3)if(i<-10||i>-6)rect(i,-14,2.5,5.2,'#414c51','#657279')
  rect(-8,-11.7,3,11.4,'#9d5838','#f3a275')
  rect(-8,-6.1,3,.35,'#f3b18c')
  for(const x of [-4,0,5,9,13])rect(x,-6,2.95,2.9,'#434e54','#99a4aa')
  rect(7,-6,1.45,1.95,'#8c979c');rect(9,-6,1.9,2,'#95a0a3')
  rect(16,0,1.6,4,'#657279','#c1c6c8')
  for(let i=0;i<20;i++)rect(slot(i).x,15.4,1.36,1.7,i<g.stored.length?'#dde7df':'#424b50','#86949b')
  for(const p of g.pallets)rect(p.x,p.z,1.8,1.75,p.count?'#ddd5c8':'#a0947e')
  const f=g.fork
  ctx.save();ctx.translate(f.x,f.z);ctx.rotate(-f.yaw)
  rect(0,0,1.55,2.4,'#ffc546','#201e19');rect(0,-.2,1.28,.94,'#414448')
  for(const x of [-.52,.52])rect(x,-1.65,.19,1.27,'#e4ebef')
  ctx.restore()
  if(large){
    ctx.font='bold .82px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
    places.forEach((_,i)=>{
      const p=waypoint(g,i)!
      ctx.fillStyle='#161d21';ctx.beginPath();ctx.arc(p.x,p.z,.75,0,Math.PI*2);ctx.fill()
      ctx.fillStyle='#fff';ctx.fillText(String(i+1),p.x,p.z)
    })
  }
  if(goal){
  const gx=Math.max(center.x-width/2/zoom+1.3,Math.min(goal.x,center.x+width/2/zoom-1.3))
  const gz=Math.max(center.z-h/2/zoom+1.3,Math.min(goal.z,center.z+h/2/zoom-1.3))
  ctx.save();ctx.translate(gx,gz);ctx.rotate(Math.PI/4)
  rect(0,0,large?1.65:1.45,large?1.65:1.45,large?'#ffce381a':'#ffce38','#ffdb69')
  if(!large)rect(0,0,.59,.59,'#684008')
  ctx.restore()
  }
  for(const w of Object.values(g.workers))if(w.active){
    ctx.save();ctx.translate(w.x,w.z);ctx.rotate(-(w.id===id?yaw:w.yaw))
    if(w.id===id){
      const grad=ctx.createRadialGradient(0,0,.2,0,0,6.8)
      grad.addColorStop(0,'#a0f7ff88');grad.addColorStop(1,'#7ecfff00')
      ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,6.8,-2.23,-.91);ctx.fill()
    }
    ctx.beginPath();ctx.moveTo(0,-1.45);ctx.lineTo(1.06,1.05);ctx.lineTo(0,.64);ctx.lineTo(-1.06,1.05);ctx.closePath()
    ctx.fillStyle=w.id===id?'#fcffff':'#59edce';ctx.fill()
    ctx.strokeStyle='#162124';ctx.lineWidth=.17;ctx.stroke();ctx.restore()
  }
}

