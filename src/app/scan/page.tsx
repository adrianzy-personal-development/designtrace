'use client';
import { FormEvent, useRef, useState } from 'react';
import { Shell } from '@/components/Shell';

type Mode='url'|'zip';
type Status={kind:'idle'}|{kind:'busy'}|{kind:'ok';text:string}|{kind:'error';text:string};
const MAX_ZIP_BYTES=25*1024*1024;
async function copyText(text:string){try{await navigator.clipboard.writeText(text);return true}catch{try{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok}catch{return false}}}
export default function Scan(){
 const [mode,setMode]=useState<Mode>('url'),[url,setUrl]=useState(''),[file,setFile]=useState<File|null>(null),[status,setStatus]=useState<Status>({kind:'idle'}),[result,setResult]=useState(''),[copied,setCopied]=useState(false); const fileRef=useRef<HTMLInputElement>(null); const busy=status.kind==='busy';
 function switchMode(next:Mode){setMode(next);setStatus({kind:'idle'});setResult('')}
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;if(mode==='url'&&!url.trim())return setStatus({kind:'error',text:'Isi URL website dulu.'});if(mode==='zip'){if(!file)return setStatus({kind:'error',text:'Pilih file ZIP dulu.'});if(file.size>MAX_ZIP_BYTES)return setStatus({kind:'error',text:'ZIP terlalu besar. Maksimum 25 MB.'})}setResult('');setStatus({kind:'busy'});try{let res:Response;if(mode==='url')res=await fetch('/api/scan-url',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:url.trim()})});else{const form=new FormData();form.append('file',file as File);res=await fetch('/api/scan-zip',{method:'POST',body:form})}const raw=await res.text();let data:{designMd?:string;summary?:string;error?:string}={};try{data=JSON.parse(raw)}catch{}if(!res.ok||!data.designMd)throw new Error(data.error||(res.status===413?'File terlalu besar untuk server.':res.status>=500?`Server error (${res.status}). Coba lagi sebentar.`:'Scan gagal.'));setResult(data.designMd);setStatus({kind:'ok',text:`SCAN COMPLETE${data.summary?` // ${data.summary}`:''}`})}catch(err){setStatus({kind:'error',text:err instanceof Error?err.message:'Scan gagal.'})}}
 async function onCopy(){const ok=await copyText(result);setCopied(ok);if(ok)setTimeout(()=>setCopied(false),1500)}
 function onDownload(){const href=URL.createObjectURL(new Blob([result],{type:'text/markdown'}));const a=document.createElement('a');a.href=href;a.download='DESIGN.md';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}
 return <Shell>
  <section className="hero reveal"><div className="eyebrow">DESIGNTRACE</div><h1>Start a<br/>new scan.</h1><p>Analyze a live website or upload a project ZIP. Evidence in, documentation out.</p></section>
  <section className="card reveal">
   <div className="switch"><button type="button" className={mode==='url'?'active':''} onClick={()=>switchMode('url')}>Website</button><button type="button" className={mode==='zip'?'active':''} onClick={()=>switchMode('zip')}>ZIP Project</button></div>
   <form onSubmit={submit}>{mode==='url'?<div className="field"><span className="muted mono">https://</span><input aria-label="Website URL" value={url} onChange={e=>setUrl(e.target.value)} placeholder="example.com" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false}/></div>:<div className="drop"><input ref={fileRef} type="file" accept=".zip,application/zip" onChange={e=>setFile(e.target.files?.[0]||null)}/><div className="drop-label"><strong>{file?file.name:'Choose project ZIP'}</strong><span>{file?`${(file.size/1024/1024).toFixed(2)} MB // TAP TO REPLACE`:'MAX 25 MB // TAP ANYWHERE TO BROWSE'}</span></div></div>}
    <button type="submit" className="go" disabled={busy}>{busy?<><span className="sp"/> SCANNING SOURCE...</>:'Scan & Generate DESIGN.md'}</button></form>
   {status.kind==='busy'&&<div className="status"><i className="live"/><span>SCANNING // <small>EXTRACTING EVIDENCE...</small></span></div>}{status.kind==='ok'&&<div className="status ok"><i/><span>{status.text}</span></div>}{status.kind==='error'&&<div className="status bad"><i/><span>{status.text}</span></div>}
  </section>
  {result&&<section className="card result"><div className="eyebrow">OUTPUT // ARTIFACT READY</div><h2>DESIGN.md</h2><p>Hasil scan tersedia sebagai markdown artifact.</p><div className="actions"><button className="btn primary" type="button" onClick={onCopy}>{copied?'COPIED ✓':'COPY'}</button><button className="btn" type="button" onClick={onDownload}>DOWNLOAD</button></div><pre>{result}</pre></section>}
 </Shell>
}
