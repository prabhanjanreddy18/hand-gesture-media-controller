import { Link, useSearchParams } from 'react-router-dom';
import { Hand, ArrowRight } from 'lucide-react';
import { GestureArt, gestures } from '@/components/GestureArt';

export function Library() {
  const [params] = useSearchParams();
  return <main className="wrap page">
    <div className="section-head intro"><div><h1>Gesture Guide</h1>
      <p>Keep one hand in view. Hold each pose briefly, then relax your hand before repeating it.</p></div>
      <Link className="btn primary" to="/practice"><Hand/>Practice Gestures</Link>
    </div>
    <div className="guide-grid">{gestures.map(g => <article className={'panel guide-card ' + (params.get('gesture')===g.key?'selected':'')} key={g.key}>
      <GestureArt gesture={g.key}/><div><h2>{g.name}</h2><strong>{g.action}</strong><p>{g.tip}</p>
      <Link className="text-link" to={'/practice?gesture='+g.key}>Practice <ArrowRight size={15}/></Link></div>
    </article>)}</div>
  </main>;
}
