import * as T from 'three'
import {Kit,ink,sides,pi,contacts} from './propsKit'
import {fallPose} from './sim/physics'
import {walkHeight} from './city3d'
import type {Worker} from './model'

const cloth=0x304151,fold=0x202b34,reflector=0xe0e3c9,vest=0xfc661a,rubber=0x191d22
// Elliptical sections form a continuous surface. Soft folds taper into cuffs.
function form(k:Kit,color:number,rings:number[][],folds=0,x=0,z=0){
  const g=new T.LatheGeometry(rings.map(([h,r])=>new T.Vector2(r,h)),20)
  const pos=g.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const [h,r,depth,dz=0]=rings[i%rings.length],angle=2*pi*Math.floor(i/rings.length)/20
    const crinkle=1+folds*(Math.sin(h*83+2*Math.sin(3*angle))+Math.cos(7*angle+h*17))*.5
    pos.setXYZ(i,Math.sin(angle)*r*crinkle,h,depth*Math.cos(angle)*crinkle+dz)
  }
  g.computeVertexNormals();k.add(g,color,x,0,z)
}
function oval(k:Kit,color:number,x:number,y:number,z:number,a:number,b:number,d:number){
  k.add(new T.SphereGeometry(1,16,11).scale(a,b,d),color,x,y,z)
}
function head(parent:T.Group,skin:number){
  const k=new Kit()
  form(k,skin,[[-.05,.054,.062],[0,.076,.079],[.029,.052,.098,-.028],[.067,.082,.111,-.009],[.132,.087,.116],[.184,.081,.099],[.226,.04,.048]])
  oval(k,skin,0,.096,-.119,.019,.029,.022)
  oval(k,0x693e2b,0,.05,-.102,.058,.042,.022)
  k.b(0x462d26,0,.052,-.125,.05,.005,.005,.002)
  for(const s of sides){
    oval(k,skin,.088*s,.104,0,.014,.036,.02)
    oval(k,0x31251d,.083*s,.145,.02,.012,.04,.057)
    k.b(ink,.074*s,.133,-.04,.016,.018,.108,.006)
    k.b(0x17222a,.041*s,.13,-.102,.091,.059,.04,.019,0,-s*.37)
    k.b(0x40565e,.041*s,.131,-.11,.085,.046,.032,.015,0,-s*.37)
    k.b(0x97b2ba,.041*s,.141,-.127,.051,.003,.002,0,0,-s*.37)
  }
  form(k,0xf5ac21,[[.168,.116,.147,-.024],[.182,.119,.151,-.022],[.19,.103,.131],[.224,.101,.123],[.263,.077,.096],[.281,.045,.066],[.286,0,0]])
  k.b(0xffb92a,0,.262,-.004,.048,.055,.168,.024)
  for(const s of sides)k.b(0xe4991b,s*.052,.248,.001,.011,.026,.152,.005)
  k.mesh(parent)
  const resp=new Kit()
  oval(resp,0xc9ccbb,0,.07,-.126,.07,.065,.041)
  for(const s of sides){
    resp.cyl(0x353c3c,s*.057,.064,-.144,.042,.05,0,pi/2,18)
    resp.cyl(0xe8e8d6,s*.057,.064,-.168,.037,.009,0,pi/2,18)
    for(let i=-2;i<=2;i++)resp.b(ink,s*.057,.064+i*.009,-.173,.048,.004,.003)
  }
  return resp.mesh(parent)
}
function joint(parent:T.Object3D,x:number,y:number,z:number){
  const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node
}
export function character(scene:T.Scene,local:boolean){
  const root=joint(scene,0,0,0),hip=joint(root,0,.9,0),chest=joint(hip,0,0,0)
  const neck=joint(chest,0,.626,-.032)
  const mask=head(neck,local?0xc1845d:0xbb7956)
  const k=new Kit()
  form(k,cloth,[[-.098,.097,.091],[-.038,.168,.129],[.07,.155,.115],[.29,.176,.13],[.48,.21,.123],[.538,.188,.113],[.59,.081,.094],[.617,.072,.081]],.037)
  form(k,vest,[[.047,.18,.138],[.067,.183,.14],[.14,.166,.133],[.25,.184,.148],[.39,.209,.159],[.473,.205,.141],[.535,.183,.124],[.577,.111,.105],[.592,.086,.092]],.035)
  for(const y of [.155,.257])form(k,reflector,[[y,.179+y*.04,.15],[y+.048,.18+y*.056,.153]],.015)
  form(k,fold,[[.575,.092,.1],[.64,.099,.104],[.647,.084,.091]])
  form(k,rubber,[[0,.17,.132],[.045,.177,.137]])
  k.b(ink,0,.298,-.148,.014,.482,.019,.004)
  k.b(0x596069,0,.02,-.131,.071,.045,.012,.004)
  for(const s of sides){
    for(const t of sides)k.b(reflector,.118*s,.42,.12*t,.046,.266,.009,.004,.16*t,0,.045*s)
    k.b(0xde5115,.089*s,.101,-.126,.109,.069,.035,.014)
    k.b(fold,.158*s,-.008,0,.043,.113,.094,.009)
  }
  k.sign('brand',0,.397,.162,.195,.073)
  k.b(0x2d3437,.099,.396,-.155,.08,.116,.04,.008)
  k.cyl(ink,.126,.501,-.169,.006,.109)
  k.mesh(chest)
  const limbs=sides.map(side=>{
    const leg=joint(hip,side*.093,0,0),shin=joint(leg,0,-.425,0)
    const thigh=new Kit(),boot=new Kit()
    form(thigh,cloth,[[-.46,.056,.062],[-.421,.077,.081],[-.372,.074,.085],[-.326,.081,.092],[-.265,.08,.092],[-.18,.091,.101],[-.062,.096,.109],[.018,.084,.095]],.075)
    thigh.b(fold,.071*side,-.235,.014,.045,.152,.127,.015)
    thigh.b(cloth,.08*side,-.179,.013,.045,.052,.143,.007)
    thigh.mesh(leg)
    form(boot,cloth,[[-.39,.067,.079],[-.339,.083,.081],[-.284,.071,.075],[-.232,.067,.075],[-.145,.073,.087],[-.082,.074,.084],[-.043,.067,.077],[.014,.075,.076],[.038,.051,.062]],.082)
    form(boot,reflector,[[-.265,.075,.079],[-.229,.073,.079]])
    boot.b(ink,0,-.044,-.062,.119,.136,.056,.026)
    boot.b(0x352f27,0,-.378,-.034,.151,.161,.232,.051)
    boot.b(0x2d2925,0,-.407,-.085,.162,.091,.265,.042)
    boot.b(rubber,0,-.453,-.063,.166,.044,.314,.018)
    for(let i=0;i<5;i++)boot.b(ink,0,-.343-i*.008,-.124-i*.011,.086,.009,.012,.004)
    boot.mesh(shin)
    const shoulder=joint(chest,side*.209,.488,0),elbow=joint(shoulder,0,-.314,0)
    const upper=new Kit(),lower=new Kit()
    form(upper,cloth,[[-.344,.045,.045],[-.299,.059,.063],[-.241,.065,.068],[-.161,.063,.073],[-.079,.073,.082],[.016,.077,.082],[.053,.056,.065],[.071,0,0]],.08)
    form(upper,reflector,[[-.167,.07,.076],[-.123,.074,.081]])
    upper.mesh(shoulder)
    form(lower,cloth,[[-.271,.045,.041],[-.237,.055,.049],[-.183,.05,.052],[-.11,.058,.058],[-.037,.064,.064],[.023,.054,.061]],.093)
    lower.cyl(0xcf581d,0,-.246,0,.055,.052)
    oval(lower,ink,0,-.31,-.014,.044,.065,.051)
    for(let i=0;i<4;i++)oval(lower,rubber,0,-.356,-.052+i*.024,.026,.048-i*.002,.014)
    oval(lower,ink,-side*.029,-.321,-.053,.022,.048,.021)
    lower.mesh(elbow)
    return {leg,shin,shoulder,elbow,side}
  })
  const ground=contacts(scene),shadow=ground.add(false,0,0,.92,.85)
  return (w:Worker,see:boolean,time:number)=>{
    root.visible=w.active&&see
    const seated=w.driving,fall=fallPose(w),seat=seated?.19:0
    root.position.set(w.x+seat*Math.sin(w.yaw),walkHeight(w.x,w.z),w.z+seat*Math.cos(w.yaw))
    root.rotation.y=w.yaw
    ground.set(shadow,root.visible&&!seated,root.position.x,root.position.z,.92,.85+fall,w.yaw,root.position.y+.013)
    if(!root.visible)return
    const motion=Math.min(1,Math.hypot(w.vx||0,w.vz||0)/2)
    const stride=motion*Math.sin((w.stride||0)*3.93)
    hip.position.y=seated?.95:.9-.71*fall+.029*Math.abs(stride)
    hip.rotation.x=-fall*1.47
    hip.rotation.z=fall*.13*(w.side||1)
    chest.rotation.x=seated?-.06:-.065-.14*motion-.38*Math.sin(fall*pi)
    chest.rotation.y=stride*.095
    neck.rotation.x=.095+.044*Math.sin(time*2)
    for(const {leg,shin,shoulder,elbow,side} of limbs){
      const a=stride*side
      leg.rotation.x=seated?1.36:a*.52+.12+fall*.22
      shin.rotation.x=seated?-1.39:-.16-Math.max(0,-a)*.65-fall*.36
      shoulder.rotation.x=fall?fall*1.92:w.held?.47:seated?.69:-a*.4
      shoulder.rotation.z=side*(.115+fall*.38)
      elbow.rotation.x=w.held?1.32:seated?.74:.21+.24*Math.max(0,-a)+fall*.76
    }
    mask.visible=w.mask
  }
}
