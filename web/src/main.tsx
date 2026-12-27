import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { createHashRouter, Link, NavLink, Outlet, RouterProvider, ScrollRestoration } from 'react-router-dom';
import { Github, ArrowUpRight, Settings as Gear } from 'lucide-react';
import { Home } from '@/pages/Home';
import { Controller } from '@/pages/Controller';
import { Library } from '@/pages/Library';
import { Practice } from '@/pages/Practice';
import { Settings } from '@/pages/Settings';
import type { Source } from '@/components/Sources';
import '@fontsource-variable/manrope';
import '@/styles/index.css';

function Shell() {
  const [source, setSource] = useState<Source>({ type: 'sample' });
  return <>
    <header className="site-header"><div className="wrap navigation">
      <Link className="brand" to="/"><img width="37" height="37" src={import.meta.env.BASE_URL + 'favicon.svg'} alt=""/>GestureFlow</Link>
      <nav aria-label="Main">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/controller">Player</NavLink>
        <NavLink to="/library">Gesture Guide</NavLink>
        <NavLink to="/practice">Practice</NavLink>
        <NavLink to="/settings"><Gear size={16}/>Settings</NavLink>
      </nav>
      <a className="github" href="https://github.com/prabhanjanreddy18/hand-gesture-media-controller" target="_blank" rel="noopener noreferrer" aria-label="Source code on GitHub"><Github size={18}/>GitHub<ArrowUpRight size={15}/></a>
    </div></header>
    <Outlet context={{ source, setSource }} />
    <ScrollRestoration />
  </>;
}

const router = createHashRouter([{ element: <Shell/>, children: [
  { path: '/', element: <Home /> },
  { path: '/controller', element: <Controller /> },
  { path: '/library', element: <Library /> },
  { path: '/practice', element: <Practice /> },
  { path: '/settings', element: <Settings /> },
]}]);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><RouterProvider router={router} /></React.StrictMode>
);
