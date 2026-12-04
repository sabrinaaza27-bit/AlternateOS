import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import type { ProjectWorkspace } from './product.tsx';
import { ProductLanding } from './components/landing.tsx';
const ProductGate = lazy(() => import('./product.tsx').then(module => ({default:module.ProductGate})));

const Workspace = lazy(() => import('./workspace-app.tsx'));
function WorkspaceEntry(props:{product?:ProjectWorkspace}){
  return <Suspense fallback={<div className="product-loading" role="status">Loading your workspace…</div>}><Workspace {...props}/></Suspense>;
}
createRoot(document.getElementById('root')!).render(<StrictMode>{location.pathname==='/'?<ProductLanding preview={import.meta.env.MODE==='vercel-preview'}/>:<Suspense fallback={<div className="product-loading" role="status">Loading AlternateOS…</div>}><ProductGate Workspace={WorkspaceEntry}/></Suspense>}</StrictMode>);
