import {weather} from './wear'
import {lightweight,lowShadowMap} from './lightweight'
import {fallPose} from './sim/physics'
import '@fontsource-variable/inter'
import '@fontsource-variable/oswald'
import './style.css'
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {buildHangar} from './hangar'
import {buildCity,loadCityWorld,walkHeight,type CityWorld} from './city3d'
import {preview2d} from './city2d'
import {buildEquipment} from './equipment'
import {Session} from './session'
import {Hud,$} from './hud'
import {Controls} from './controls'

async function run(){
  const embedded=new URLSearchParams(location.search).has('embed')
  const canvas=$<HTMLCanvasElement>('world')
  // If WebGL 2 is unavailable, show the live 2D map of the same real city data.
  if(!document.createElement('canvas').getContext('webgl2')){
    try{await preview2d(canvas);return}catch(e){console.error(e)}
  }
  const mobile=matchMedia('(pointer:coarse)').matches
  const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'})
  const gl=renderer.getContext()
  const gpuInfo=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=gpuInfo?String(gl.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL)):''
  const cores=navigator.hardwareConcurrency||8
  const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??8
  const saveData=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData===true
  const quality=new URLSearchParams(location.search).get('quality')
  // Software rasterisers and very small machines get the lightweight pipeline.
  // Real GPUs keep the full PBR, patina, bump and reflection path.
  let light=quality==='low' || (quality!=='high' && (saveData || cores<=4 || memory<=4 ||
    /swiftshader|llvmpipe|softpipe|software|swangle/i.test(gpu)))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.98
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.05,4600)
  scene.add(camera)
  buildHangar(scene)
  if(!mobile && !light){
    const generator=new T.PMREMGenerator(renderer)
    const room=new RoomEnvironment()
    scene.environment=generator.fromScene(room,.04).texture
    scene.environmentIntensity=.22
    room.dispose();generator.dispose()
  }
  // Load the real Zarechny (OpenStreetMap + DEM) around the hangar. If the
  // assets are missing the hangar still works on its own.
  let cityWorld:CityWorld|undefined
  if(!embedded)try{
    const label=document.querySelector('#loading span');if(label)label.textContent='Загрузка Заречного…'
    cityWorld=await loadCityWorld()
    buildCity(scene,cityWorld)
  }catch(e){console.error('Не удалось загрузить город Заречный',e)}
  const draw=buildEquipment(scene,camera)
  if(light){lightweight(scene);lowShadowMap(scene,1024)}else weather(scene)
  const s=new Session(),hud=new Hud(s),controls=new Controls(s,hud,canvas)
  // Diagnostics handle for automated QA and performance profiling.
  ;(window as unknown as {__vector?:unknown}).__vector={renderer,scene,camera,session:s,controls,city:cityWorld}
  let last=performance.now(),frames=0,total=0,bob=0,settle=true
  const maxRatio=Math.min(devicePixelRatio,mobile?1.35:1.65)
  let ratio=maxRatio
  function resize(){
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.fov=camera.aspect<1?78:65
    camera.updateProjectionMatrix()
  }
  let resizeNext=true, lost=false, lastShadow=-1, serial='', movingUntil=0, shadowPending=false, shadowReady=false
  let sceneKey='',viewKey=''
  function invalidate(){
    resizeNext=true
    sceneKey=viewKey=''
    settle=true
  }
  addEventListener('resize',invalidate)
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    lost=true
    s.save();controls.clear()
    $('loading').hidden=false
    $('loading').textContent='Восстановление графики…'
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false
    renderer.shadowMap.autoUpdate=false
    last=performance.now()
    invalidate()
    // Render targets are lost with the context, so the depth map is rebuilt once.
    shadowReady=false
  })
  s.onReset=()=>{hud.reset();controls.sync();settle=true;shadowReady=false}
  if(!embedded)s.resumeRoom()
  if(embedded){
    document.body.classList.add('embedded')
    const noise=document.createElement('canvas')
    noise.width=noise.height=96
    const context=noise.getContext('2d')!
    const pixels=context.createImageData(96,96)
    for(let i=0;i<pixels.data.length;i+=4){
      const value=Math.random()*255
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value
      pixels.data[i+3]=255
    }
    context.putImageData(pixels,0,0)
    const grain=document.createElement('div')
    grain.className='film-grain';grain.style.backgroundImage='url('+noise.toDataURL()+')'
    document.body.append(grain)
  }
  document.addEventListener('visibilitychange',()=>{
    last=performance.now()
    if(document.hidden){s.save();controls.clear()}
  })
  const desired=new T.Vector3()
  let driving=false
  function frame(now:number){
    if(lost){requestAnimationFrame(frame);return}
    if(resizeNext){resize();resizeNext=false;viewKey=''}
    const delta=(now-last)/1000
    const dt=Math.min(.2,Math.max(0,delta))
    last=now
    const input=controls.getInput(dt)
    s.step(dt,input,!!hud.page)
    const player=controls.worker
    const heading=controls.angle
    if(driving!==player.driving){driving=player.driving;settle=true}
    if(!hud.page && !driving)bob+=dt*9*Math.min(1,Math.hypot(input.forward,input.right))
    const fall=fallPose(player)
    camera.rotation.set(controls.pitch*(1-fall*.86)-.31*fall,heading,fall*(player.side||1)*.82,'YXZ')
    if(driving && controls.external){
      const back=4.9
      const x=player.x+back*Math.sin(heading),z=player.z+back*Math.cos(heading)
      desired.set(T.MathUtils.clamp(x,-17,17),3.72,T.MathUtils.clamp(z,-16.7,17))
    }else if(driving){
      desired.set(player.x+.19*Math.sin(player.yaw),1.96+walkHeight(player.x,player.z),player.z+.19*Math.cos(player.yaw))
    }else desired.set(player.x,1.68-1.38*fall+Math.sin(bob)*.021+walkHeight(player.x,player.z),player.z)
    camera.position.lerp(desired,settle||!s.room?1:1-Math.exp(-dt*26));settle=false
    camera.updateMatrixWorld()
    hud.update(heading,now)
    const g=s.state,f=g.fork,b=g.workers[s.id==='p1'?'p2':'p1']
    // Reuse the last frame while idle. The HUD, input, network and simulation
    // keep their own cadence. Cache the light's depth map across camera motion.
    const view=[camera.position.x,camera.position.y,camera.position.z,heading,controls.pitch].join('/')
    const state=[s.id,b.fall,g.doors,g.physicsVersion,g.mode,g.open,g.stock,g.stage,g.filled,g.table,g.blade,g.stored.length,
      f.x,f.z,f.yaw,f.lift,f.driver,f.cargo,b.active,b.x,b.z,b.yaw,b.mask,b.held,player.held,
      g.supplies.bags,g.supplies.cords,g.supplies.liners,g.supplies.blades,
      ...g.pallets.map(p=>p.place+p.count)].join('/')
    const animation=[g.open,g.table,g.stock,f.driver].join('/')
    if(animation!==serial){
      if(serial || g.open)movingUntil=now+2500
      serial=animation
    }
    const atTable=Math.hypot(player.x-7,player.z+6)<3 && g.table!=='empty'
    const animate=now<movingUntil || !!player.held || !!b.held || g.table==='pouring' || atTable
    const dirty=state!==sceneKey
    const paused=!!hud.page && !s.room
    const moving=view!==viewKey || dirty || (animate && !paused)
    const shadowEvery=light?180:mobile?90:84
    if(moving){
      draw(g,s.id,dt)
      // The sun never moves, so its depth map only follows shadow casters, not
      // camera motion or resolution changes. During motion it refreshes at a
      // bounded cadence and finishes with one accurate pass as soon as the
      // scene settles.
      if(dirty || animate || !shadowReady){
        if(!shadowReady || now-lastShadow>=shadowEvery){
          renderer.shadowMap.needsUpdate=true;lastShadow=now;shadowPending=false;shadowReady=true
        }else shadowPending=true
      }
      renderer.render(scene,camera)
      viewKey=view;sceneKey=state
      $('loading').hidden=true
    }else if(shadowPending){
      shadowPending=false
      renderer.shadowMap.needsUpdate=true;lastShadow=now;shadowReady=true
      renderer.render(scene,camera)
    }else{
      requestAnimationFrame(frame)
      return
    }
    // Adjust resolution with hysteresis so a transient shader compile doesn't reduce quality.
    if(delta>0 && !hud.page){
      frames++;total+=delta
      if(total>2.6){
        const fps=frames/total
        const floor=fps<12?.53:(mobile||light)?.62:.72
        // Still far below interactive speed at reduced resolution: switch the
        // remaining PBR/patina/reflection materials to the lightweight set once.
        if(!light && fps<21 && ratio<=.73){
          light=true;lightweight(scene);lowShadowMap(scene,1024)
          sceneKey=viewKey='';settle=true;shadowReady=false
        }
        const next=fps<29?Math.max(floor,ratio-.18):fps>53?Math.min(maxRatio,ratio+.12):ratio
        if(next!==ratio){ratio=next;resizeNext=true}
        total=frames=0
      }
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
run().catch(e=>{
  console.error(e)
  $('loading').textContent='Не удалось запустить 3D. Проверьте поддержку WebGL 2 и обновите страницу.'
})
