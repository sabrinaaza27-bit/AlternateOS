import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// One optional motion owner. No engine, application state, or global defaults are changed.
export function mountLandingMotion(root:HTMLElement,onStage:(stage:number)=>void):()=>void {
  gsap.registerPlugin(ScrollTrigger);
  const teardown:(()=>void)[]=[];
  const context=gsap.context(()=>{
    gsap.fromTo(root.querySelectorAll('.lp-word'),{y:24,opacity:.35},{y:0,opacity:1,duration:1,stagger:.055,ease:'power3.out'});
    root.querySelectorAll<HTMLElement>('[data-reveal]').forEach(element=>{
      gsap.fromTo(element,{y:24,opacity:.55},{y:0,opacity:1,duration:.85,ease:'power3.out',scrollTrigger:{trigger:element,start:'top 92%',once:true}});
    });
    root.querySelectorAll<HTMLElement>('[data-story-step]').forEach((element,index)=>{
      ScrollTrigger.create({trigger:element,start:'top 60%',end:'bottom 60%',onEnter:()=>onStage(index),onEnterBack:()=>onStage(index)});
    });
    const field=root.querySelector<HTMLElement>('[data-hero-field]');
    const hero=root.querySelector<HTMLElement>('.lp-hero');
    if(field&&hero){
      gsap.to(field,{y:45,ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:1}});
      gsap.to(root.querySelectorAll('[data-beam]'),{strokeDashoffset:-560,duration:9,repeat:-1,ease:'none'});
    }
    if(matchMedia('(pointer: fine) and (min-width: 900px)').matches){
      const lenis=new Lenis({lerp:.09,smoothWheel:true,syncTouch:false,anchors:false});
      lenis.on('scroll',ScrollTrigger.update);
      const tick=(time:number)=>lenis.raf(time*1000);
      gsap.ticker.add(tick);
      teardown.push(()=>{gsap.ticker.remove(tick);lenis.destroy();});
      if(hero&&field){
        const svg=field.querySelector('svg');
        const xTo=gsap.quickTo(svg,'x',{duration:.7,ease:'power3.out'}),yTo=gsap.quickTo(svg,'y',{duration:.7,ease:'power3.out'});
        const move=(event:PointerEvent)=>{const b=hero.getBoundingClientRect();xTo((event.clientX-b.left-b.width/2)*.012);yTo((event.clientY-b.top-b.height/2)*.012);};
        const reset=()=>{xTo(0);yTo(0);};
        hero.addEventListener('pointermove',move,{passive:true});hero.addEventListener('pointerleave',reset);window.addEventListener('blur',reset);
        teardown.push(()=>{hero.removeEventListener('pointermove',move);hero.removeEventListener('pointerleave',reset);window.removeEventListener('blur',reset);});
      }
      root.querySelectorAll<HTMLElement>('[data-magnetic]').forEach(element=>{
        const xTo=gsap.quickTo(element,'x',{duration:.4,ease:'power3.out'}),yTo=gsap.quickTo(element,'y',{duration:.4,ease:'power3.out'});
        const move=(event:PointerEvent)=>{const b=element.getBoundingClientRect();xTo((event.clientX-b.left-b.width/2)*.07);yTo((event.clientY-b.top-b.height/2)*.07);};
        const reset=()=>{xTo(0);yTo(0);};
        element.addEventListener('pointermove',move,{passive:true});element.addEventListener('pointerleave',reset);element.addEventListener('focus',reset);
        teardown.push(()=>{element.removeEventListener('pointermove',move);element.removeEventListener('pointerleave',reset);element.removeEventListener('focus',reset);});
      });
    }
  },root);
  const refresh=()=>ScrollTrigger.refresh();
  const images=Array.from(root.querySelectorAll('img'));
  images.forEach(img=>img.addEventListener('load',refresh));
  let disposed=false;
  void document.fonts.ready.then(()=>{if(!disposed)refresh();});
  refresh();
  return()=>{disposed=true;teardown.forEach(fn=>fn());images.forEach(img=>img.removeEventListener('load',refresh));context.revert();};
}
