import * as T from 'three'
import {randomSource,surface} from './sceneryFloor'

// Bake soot, corrosion and water runs into one repeating field. Sampling in
// local metres keeps paint damage attached to moving vehicles and doors.
export function weather(scene:T.Scene){
  const rand=randomSource(910)
  const c=surface(768)
  c.fillStyle='#dddddc';c.fillRect(0,0,768,768)
  const noise=surface(384)
  const pixels=noise.createImageData(384,384)
  for(let i=0;i<pixels.data.length;i+=4){
    const v=rand()*255
    pixels.data.set([v,v,v,255],i)
  }
  noise.putImageData(pixels,0,0)
  for(const [size,alpha] of [[11,.24],[43,.16],[95,.15],[318,.18]]){
    c.globalAlpha=alpha;c.drawImage(noise.canvas,0,0,size,size,0,0,768,768)
  }
  for(let i=0;i<1200;i++){
    const x=rand()*768,y=rand()*768,len=rand()**3*207+7
    const grad=c.createLinearGradient(0,y,0,y+len)
    grad.addColorStop(0,'#49372a');grad.addColorStop(1,'#62422800')
    c.globalAlpha=.05+rand()*.33;c.fillStyle=grad;c.fillRect(x,y,.7+rand()**5*12,len)
  }
  for(let i=0;i<8500;i++){
    const x=rand()*768,y=rand()*768
    c.globalAlpha=.23+rand()*.7;c.fillStyle=rand()<.6?'#363433':'#aa6535'
    c.fillRect(x,y,.5+rand()**5*6,rand()*2)
  }
  const texture=new T.CanvasTexture(c.canvas)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  const materials=new Set<T.MeshStandardMaterial>()
  scene.traverse(obj=>{
    if(!(obj instanceof T.Mesh) || obj.geometry.type==='PlaneGeometry')return
    const m=obj.material
    if(!(m instanceof T.MeshStandardMaterial)||materials.has(m))return
    materials.add(m)
    m.onBeforeCompile=shader=>{
      shader.uniforms.patina={value:texture}
      shader.vertexShader='varying vec3 stainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 coord=position;
      #ifdef USE_INSTANCING
        coord=(instanceMatrix*vec4(coord,1.)).xyz;
      #endif
      stainPos=coord;`)
      shader.fragmentShader='varying vec3 stainPos; uniform sampler2D patina;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uvWear=vec2(stainPos.x+stainPos.z*.81,stainPos.y+.09*stainPos.x-.055*stainPos.z);
        vec3 wear=texture2D(patina,uvWear*.325).rgb;
        float soil=1.-smoothstep(.05,1.86,stainPos.y+.92*(wear.g-.7));
        float rust=smoothstep(.045,.25,wear.r-wear.b);
        diffuseColor.rgb*=clamp((wear*1.61-.205)*(1.-.32*soil),.23,1.27);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.133,.045,.012),rust*.72);
      `)
    }
  })
}

export function wearSlabs(ctx:CanvasRenderingContext2D){
  const rand=randomSource(4325)
  ctx.save()
  ctx.globalCompositeOperation='multiply'
  // Interrupted, rubbed tyre paths, repeated turns and oil spotting around the bays.
  for(const site of [-8,-4,0,5,9]){
    for(let i=0;i<8;i++){
      const bend=(rand()-.55)*6
      for(const side of [-.56,.56]){
        const x=site+side+(rand()-.5)*.43
        for(let j=0;j<7;j++){
          const u=x+j*.025
          ctx.beginPath();ctx.moveTo(u,-5+rand()*2)
          ctx.bezierCurveTo(u,-1.8,u+bend*.4,2,u+bend,4+rand()*2)
          ctx.strokeStyle='#392e28';ctx.lineWidth=.018+rand()*.032;ctx.globalAlpha=.022+rand()*.075;ctx.stroke()
        }
      }
    }
  }
  for(let i=0;i<180;i++){
    const x=rand()*31-15.5,z=rand()*24-9
    const size=.025+rand()**4*.44
    for(let j=0;j<32;j++){
      const a=rand()*6.28,r=rand()**2*size*2
      ctx.fillStyle=j%6?'#403730':'#897650'
      ctx.globalAlpha=.03+rand()*.16
      ctx.beginPath();ctx.arc(x+Math.cos(a)*r,z+Math.sin(a)*r,.005+size*rand()**4*.95,0,6.29);ctx.fill()
    }
  }
  function crack(x:number,z:number,a:number,n:number){
    ctx.beginPath();ctx.moveTo(x,z)
    for(let i=0;i<n;i++){
      a+=(rand()-.5)*1.45;x+=Math.cos(a)*rand()*.17;z+=Math.sin(a)*rand()*.17
      ctx.lineTo(x,z)
    }
    ctx.lineWidth=.005+rand()*.018;ctx.globalAlpha=.24+rand()*.34;ctx.strokeStyle='#271f1a';ctx.stroke()
  }
  for(let i=0;i<175;i++)crack(Math.round(rand()*6-3)*4.5,rand()*28-11,rand()*6.28,7+rand()*22)
  ctx.restore()
}
