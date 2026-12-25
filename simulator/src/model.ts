export type Mode = 'solo'|'coop'|'bot'
export type Point = { x:number; z:number }
export type Pose = Point & { yaw:number }
export type Input = { forward:number; right:number; lift:number; brake:boolean; sprint:boolean; yaw:number }
export type Option = { action:string; label:string }
export type Held = 'sack'|'bag'|'liner'|'cord'|null
export interface Worker extends Pose {
  id:string; active:boolean; driving:boolean; held:Held; heldId:string|null
  source?:'truck'|'line'
  mask:boolean; dirt:number // 0..1
  moved:number; poured:number; trips:number; seconds:number
}
export interface Pallet extends Point {
  id:string; count:number; place:'loading'|'reserve'|'line'|'fork'; y:number
  sacks?:string[]
}
export type DockSite = 'loading'|'reserve'|'line'|'rig'|'warehouse'
export type Dock = { site: DockSite; phase: 'align'|'raise'|'lower'; item: string }
export interface TruckLift extends Pose {
  driver:string|null; speed:number; lift:number // m/s, meters
  cargo:string|null // pallet ID or 'big'
  dock?:Dock
}
export type Stage = 'empty'|'hung'|'fixed'|'lined'|'full'|'gathered'|'closed'|'tied'|'ready'|'transit'
export interface Game {
  mode:Mode; elapsed:number; done:boolean
  workers:Record<string,Worker> // 'p1', 'p2' (p2 is bot in bot mode)
  botSpeed: 1|2|3
  serial?:number; pourBy?:string; tableId?:string; lastWork?:number; lastUnload?:number
  open:boolean; stock:number; pallets:Pallet[]; fork:TruckLift
  stage:Stage; filled:number; table:'empty'|'sack'|'cut'|'pouring'
  pour:number // 0..1
  blade:number // cuts left
  supplies:{ bags:number; liners:number; blades:number; cords:number }
  stored:string[] // sequential unique ids
  stats:{ unload:number; pallets:number; trips:number; transport:number; cycles:number[];
    blades:number; bags:number; liners:number; cords:number; idle:number }
}
export const sites={
  truck:{x:-8,z:-6},loading:{x:-4,z:-6},reserve:{x:0,z:-6},line:{x:5,z:-6},
  table:{x:7,z:-6},rig:{x:9,z:-6},supplies:{x:13,z:-6},service:{x:16,z:0},
}
export const slot=(i:number):Point=>({x:-15.2+i*1.6,z:15.4})
export const forkOffset=1.8 // distance from center of cab to center of cargo

export interface Loose extends Point {
  id:string; kind:'drum'|'crate'|'sack'; source?:'truck'|'line'
  y:number; q:number[]; v:number[]; spin:number[]; asleep:boolean
}
export interface Worker {
  vx?:number; vz?:number; fall?:number; side?:number; stride?:number; stumbleAt?:number
}
export interface Game { loose?:Loose[]; doors?:number; physicsVersion?:number }
