import {createElement, Package, Warehouse, UserRound, UsersRound, Bot, Timer, Pause,
  Map, CircleHelp, ChevronDown, X, Play, ChevronRight, RotateCcw, Copy, Truck, Navigation,
  Forklift, Layers3, Box, ClipboardList, Check, ArrowUp, ArrowDown, Wind, Mouse, ChartNoAxesCombined,
  Crosshair, Maximize2, PackageOpen, Camera, LogOut, Hand, Octagon, Plus, Move, Settings2
} from 'lucide'
const icons={
  package:Package,warehouse:Warehouse,solo:UserRound,coop:UsersRound,bot:Bot,clock:Timer,pause:Pause,
  map:Map,help:CircleHelp,down:ChevronDown,x:X,play:Play,right:ChevronRight,reset:RotateCcw,copy:Copy,
  truck:Truck,location:Navigation,fork:Forklift,pallet:Layers3,box:Box,report:ClipboardList,check:Check,
  up:ArrowUp,bottom:ArrowDown,wind:Wind,mouse:Mouse,chart:ChartNoAxesCombined,aim:Crosshair,
  expand:Maximize2,open:PackageOpen,camera:Camera,exit:LogOut,hand:Hand,brake:Octagon,plus:Plus,move:Move,settings:Settings2
}
const custom={
  mask:'<path d="M6.2 10.5 8.5 6.4Q9 5 10.7 5h2.6q1.7 0 2.2 1.4l2.3 4.1M8 17q4 4.2 8 0M7 8 4 4M17 8l3-4"/><rect x="2" y="10" width="5.5" height="7" rx="1.5" transform="rotate(-16 5 13.5)"/><rect x="16.5" y="10" width="5.5" height="7" rx="1.5" transform="rotate(16 19 13.5)"/><circle cx="12" cy="13" r="2.2"/>',
  knife:'<path d="m15 5 6-3-1 6-3 3M3 16 14 5l5 5L8 21H4l-2-2zM8 16l6-6M13 7l4 4M5 18l1 1"/>',
  target:'<path d="m12 1.5 10.5 10.5L12 22.5 1.5 12z"/><path fill="currentColor" d="M9.5 12 12 9.5l2.5 2.5-2.5 2.5z"/>',
  stripes:'<path fill="currentColor" stroke="none" d="M1 19 6 5h4L5 19zm6 0 5-14h4l-5 14zm6 0 5-14h4l-5 14z"/>',
}
export type Icon=keyof typeof icons|keyof typeof custom
export function ico(n:Icon){
  if(n in custom)return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+custom[n as keyof typeof custom]+'</svg>'
  return createElement(icons[n as keyof typeof icons],{'stroke-width':1.8,'aria-hidden':'true'}).outerHTML
}
export const modes={solo:'Одиночная',bot:'С ботом',coop:'Кооператив'}
export const fmt=(n:number)=>n.toLocaleString('ru-RU')
export const num=(n:number)=>String(n).padStart(2,'0')
export function duration(n:number){
  return [Math.floor(n/3600),Math.floor(n/60)%60,Math.floor(n)%60].map(num).join(':')
}
