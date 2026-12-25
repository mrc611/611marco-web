import type {Game, Input} from './model'

export type Request =
  | {type:'join'; room:string; key:string}
  | {type:'input'; input:Input}
  | {type:'act'; action:string}
export type Reply =
  | {type:'welcome'; id:string; room:string; state:Game}
  | {type:'state'; state:Game}
  | {type:'notice'|'error'; text:string}

export function readInput(v:unknown):Input | undefined {
  if(!v || typeof v!=='object')return
  const i=v as Input
  if (![i.forward,i.right,i.lift,i.yaw].every(Number.isFinite) || Math.abs(i.yaw)>1e5) return
  const bound=(n:number)=>Math.min(1, Math.max(-1,n))
  return {forward:bound(i.forward),right:bound(i.right),lift:bound(i.lift),
    yaw:i.yaw, sprint:i.sprint===true, brake:i.brake===true}
}
