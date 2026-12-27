const sections=[...document.querySelectorAll('main>section')]
const dir=document.querySelector('#directory')
let current=0
function track(){
 current=sections.reduce((n,el,i)=>el.getBoundingClientRect().top<=innerHeight*.45?i:n,0)
 if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-1)current=sections.length-1
 document.querySelector('#page').textContent=String(current+1).padStart(2,'0')+' / '+sections.length
}
function gotoPage(i){dir.close();sections[Math.max(0,Math.min(sections.length-1,i))].scrollIntoView({behavior:calm.matches?'instant':'smooth'})}
function turn(n){gotoPage((current+n+sections.length)%sections.length)}
function directory(){dir.showModal()}
sections.forEach((s,i)=>{
 const b=document.createElement('button')
 b.textContent=String(i+1).padStart(2,'0')+'　'+s.dataset.link
 b.onclick=()=>gotoPage(i)
 dir.querySelector('div').appendChild(b)
})
document.querySelectorAll('main a').forEach(a=>{a.target='_blank';a.rel='noopener'})
window.addEventListener('scroll',track,{passive:true})
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.target.nodeName==='INPUT')return
 if(e.key==='ArrowRight')turn(1)
 if(e.key==='ArrowLeft')turn(-1)
})
function openPrototype(){location.href=publicLink('prototype/')}
function catalog(q='',view='catalog'){
 const dest = new URL(publicLink('catalog/'),location.href)
 if(q)dest.searchParams.set('q',q)
 if(view!=='catalog')dest.searchParams.set('view',view)
 location.href=dest
}
function publicLink(suffix){return '/bergauf/'+suffix}
document.querySelector('#website-search').onsubmit=e=>{
 e.preventDefault()
 catalog(e.target.querySelector('input').value.trim()||'клей для ванной')
}
track()
