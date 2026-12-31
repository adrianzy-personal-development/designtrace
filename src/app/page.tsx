import Link from 'next/link';
import {Shell} from '@/components/Shell';

export default function Home(){
 return <Shell>
  <section className="hero reveal">
   <div className="eyebrow">DESIGNTRACE // SCANNER 0.1</div>
   <h1>Scan.<br/>Decode.<br/>Document.</h1>
   <p>Reverse-engineer website atau project ZIP menjadi <b>DESIGN.md</b> berbasis evidence. Tanpa tebak-tebakan visual.</p>
  </section>
  <section className="card reveal">
   <div className="eyebrow">READY STATE</div>
   <h2>Initialize a scan</h2>
   <p>Masukkan URL live atau upload project ZIP. Scanner akan membaca source dan menyusun artefak design system.</p>
   <Link className="go" href="/scan">[ START SCANNER ] <span>→</span></Link>
  </section>
  <section className="card reveal">
   <div className="eyebrow">OUTPUT MODULES</div>
   <div className="feature-row"><span className="pill">colors</span><span className="pill">type</span><span className="pill">layout</span><span className="pill">components</span><span className="pill">motion</span><span className="pill">responsive</span></div>
   <div className="stats"><div className="stat"><b>URL</b><small>LIVE SOURCE</small></div><div className="stat"><b>ZIP</b><small>PROJECT SOURCE</small></div><div className="stat"><b>MD</b><small>DESIGN ARTIFACT</small></div></div>
  </section>
 </Shell>
}
