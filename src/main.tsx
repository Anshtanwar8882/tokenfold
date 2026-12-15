import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Layers, RotateCcw, ArrowUpRight, Clock3} from 'lucide-react'
import {example,estimate} from './engine'
import './style.css'

const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const money = (n:number)=>usd.format(n)
const key='tokenfold:v1'
function restore(){
 try {
  const data=JSON.parse(localStorage.getItem(key) || 'null')
  estimate(data)
  return data as typeof example
 } catch {return example}
}
function App(){
 const [work,set]=useState(restore)
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(work))}catch{/* storage disabled */}},[work])
 const result=estimate(work)
 const share=result.current?result.saved/result.current:0
 function field(name:'requests'|'input'|'output',label:string){
  return <label>{label}<input type="number" min="0" max="1000000000000" value={work[name]||''} placeholder="0" onChange={e=>{
   const n=Number(e.target.value)
   if(Number.isSafeInteger(n)&&n>=0&&n<=1e12)set({...work,[name]:n})
  }}/></label>
 }
 return <main>
 <header><strong><Layers size={28}/>Tokenfold</strong><a href="https://aistudio.google.com/docs/pricing#gemini-2.5-flash-lite">Google pricing <ArrowUpRight size={16}/></a></header>
 <section><small>01 / TEXT API CALCULATOR</small>
 <h1>What could you save?</h1>
 <p>See how moving flexible requests into batches changes your monthly bill.</p></section>
 <article>
 <div className="panel">
 <div className="row"><h2>Your workload</h2><button onClick={()=>set(example)}><RotateCcw size={14}/> Reset example</button></div>
 <div className="model"><b>✦</b> Gemini 2.5 Flash-Lite</div>
 {field('requests','Monthly requests')}
 <div className="pair">{field('input','Input tokens / request')}{field('output','Output tokens / request')}</div>
 <label><span className="row"><span><Clock3 size={16}/> Can wait up to 24 hours</span><strong>{work.batch}%</strong></span>
 <input type="range" value={work.batch} onChange={e=>set({...work,batch:+e.target.value})}/></label>
 <label className="check"><input type="checkbox" checked={work.committed} onChange={e=>set({...work,committed:e.target.checked})}/>Model a 20% Meterline discount</label>
 <p>Hypothetical discount on the bill after batching.</p>
 </div>
 <div className="panel dark" aria-live="polite">
 <small>ESTIMATED ANNUAL SAVINGS</small>
 <div className="total">{money(result.annual)}</div>
 <em>{(share*100).toFixed(1)}% lower spend</em>
 <div className="bar"><div style={{width:(1-share)*100+'%'}}/></div>
 <div className="row">Current monthly bill<strong>{money(result.current)}</strong></div>
 <div className="row">Batch savings<strong>{money(result.batching)}</strong></div>
 <div className="row">Commitment savings<strong>{money(result.commitment)}</strong></div>
 <div className="row final">New monthly bill<strong>{money(result.monthly)}</strong></div>
 <p>{result.saved<50?'Limited savings at this volume. Check whether changing your workflow is worth the effort.':'Batch only work that can wait, such as overnight tagging or offline summaries.'}</p>
 </div></article>
 <footer>Paid text tokens · USD per million · Standard $0.10 in / $0.40 out · Batch $0.05 in / $0.20 out</footer>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
