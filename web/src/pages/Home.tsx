import { Link } from 'react-router-dom';
import { ArrowRight, Hand, Play, ShieldCheck } from 'lucide-react';
import { Sources } from '@/components/Sources';
import { GestureArt, gestures } from '@/components/GestureArt';

export function Home() {
  return <main>
    <section className="hero">
      <div className="wrap hero-inner">
        <div className="eyebrow"><span className="wave"><i/><i/><i/><i/><i/></span> Touchless media control</div>
        <h1>Control your media <br/>without <em>touching a thing.</em></h1>
        <p>Play, pause, seek and adjust volume with seven hand gestures. Your camera stays out of the picture.</p>
        <div className="actions">
          <Link className="btn primary" to="/controller"><Play fill="currentColor" size={17}/>Launch Player</Link>
          <Link className="btn secondary" to="/practice"><Hand/>Practice Gestures</Link>
        </div>
      </div>
    </section>
    <div className="wrap landing-body">
      <section className="quick">
        <div><h2>Quick play</h2><p>Choose a video or audio file, or stream from YouTube.</p></div>
        <Sources home/>
      </section>
      <section className="overview">
        <div className="section-head"><h2>Gesture controls</h2><Link className="text-link" to="/library">View gesture guide <ArrowRight size={16}/></Link></div>
        <div className="gesture-strip">{gestures.map(g =>
          <Link className="gesture-tile" key={g.key} to={'/library?gesture=' + g.key}>
            <GestureArt gesture={g.key}/><h3>{g.name}</h3><span>{g.action}</span>
          </Link>)}</div>
      </section>
      <div className="privacy"><ShieldCheck size={21}/><p><strong>Private by design.</strong> Camera frames stay on your device. Loading a YouTube video connects to YouTube.</p></div>
    </div>
  </main>;
}
