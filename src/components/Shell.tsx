'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

function Icon({name}:{name:'home'|'search'|'info'|'menu'|'scan'|'folder'|'arrow'}) {
  const common={width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round' as const,strokeLinejoin:'round' as const};
  if(name==='home') return <svg {...common}><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg>;
  if(name==='search') return <svg {...common}><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>;
  if(name==='info') return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M12 10v6"/><path d="M12 7.2h.01"/></svg>;
  if(name==='scan') return <svg {...common}><path d="M4 7V5a1 1 0 0 1 1-1h2"/><path d="M17 4h2a1 1 0 0 1 1 1v2"/><path d="M20 17v2a1 1 0 0 1-1 1h-2"/><path d="M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M7 12h10"/></svg>;
  if(name==='folder') return <svg {...common}><path d="M3.5 7.5h6l1.5 2h9.5v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><path d="M3 9.5h17"/></svg>;
  if(name==='arrow') return <svg {...common}><path d="M5 12h13"/><path d="m13 7 5 5-5 5"/></svg>;
  return <svg {...common}><path d="M5 8h14"/><path d="M5 12h14"/><path d="M5 16h14"/></svg>;
}

export function Shell({children}:{children:React.ReactNode}){
  const path=usePathname();
  const [open,setOpen]=useState(false);
  const active=path.startsWith('/scan')?1:path.startsWith('/info')?2:0;
  useEffect(()=>setOpen(false),[path]);
  useEffect(()=>{
    const onMove=(e:PointerEvent)=>{
      if(e.pointerType==='mouse'){
        document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
        document.documentElement.style.setProperty('--my', `${e.clientY}px`);
      }
    };
    const onScroll=()=>{
      const max=document.documentElement.scrollHeight-window.innerHeight;
      document.documentElement.style.setProperty('--scroll', max>0 ? `${window.scrollY/max}` : '0');
    };
    window.addEventListener('pointermove',onMove,{passive:true});
    window.addEventListener('scroll',onScroll,{passive:true});
    onScroll();
    return()=>{
      window.removeEventListener('pointermove',onMove);
      window.removeEventListener('scroll',onScroll);
    };
  },[path]);
  return <>
    <div className="scroll-progress" style={{transform:'scaleX(var(--scroll, 0))'}} />
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="logo" aria-label="DesignTrace home"><span className="sq"><Icon name="scan"/></span><span>DesignTrace</span></Link>
        <button id="mb" className={open?'open':''} onClick={()=>setOpen(v=>!v)} aria-label={open?'Close menu':'Open menu'} aria-expanded={open}><span/></button>
      </div>
      <div className={'mw '+(open?'open':'')}>
        <div className="mw-clip"><nav>
          <Link href="/" className="menu-link"><Icon name="home"/><span>Home</span></Link>
          <Link href="/scan" className="menu-link"><Icon name="search"/><span>Scanner</span></Link>
          <Link href="/info" className="menu-link"><Icon name="info"/><span>About</span></Link>
        </nav></div>
      </div>
    </header>
    <main key={path} className="main page-transition">{children}</main>
    <nav className="bn" aria-label="Primary navigation"><div>
      <i className="ind" style={{transform:`translateX(${active*100}%)`}} />
      <Link className={active===0?'on':''} href="/"><Icon name="home"/><small>Home</small></Link>
      <Link className={active===1?'on':''} href="/scan"><Icon name="search"/><small>Finder</small></Link>
      <Link className={active===2?'on':''} href="/info"><Icon name="info"/><small>Info</small></Link>
    </div></nav>
  </>;
}
