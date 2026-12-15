#education>.container,#certificates>.container,#certificates>.cert-marquee-row,#testimonials>.container{display:none!important}

.jx{max-width:1180px;margin:0 auto;padding:0 clamp(1rem,4vw,2rem)}
.jx-head{display:flex;align-items:flex-end;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:2rem;padding-bottom:1.4rem;border-bottom:1px solid rgba(255,255,255,.4)}
.jx-head h2{margin:0;color:#fff;font:700 clamp(2rem,5vw,3.6rem)/1.05 'Space Grotesk','Inter',sans-serif;letter-spacing:-.03em}
.jx-note{margin:0;color:#8d90a0;font:400 .88rem 'Inter',sans-serif}

[data-tilt]{position:relative;transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .15s ease-out,border-color .25s ease}
[data-tilt]::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.14),transparent 55%);transition:opacity .25s ease}
[data-tilt]:hover::after{opacity:1}

.jt{position:relative;padding-left:2.2rem;max-width:820px}
.jt-line{position:absolute;left:.45rem;top:.5rem;bottom:.5rem;width:1px;background:rgba(255,255,255,.18)}
.jt-line::after{content:"";position:absolute;inset:0;background:#fff;transform-origin:top;transform:scaleY(var(--p,0))}
.jt-it{position:relative;margin-bottom:2rem}
.jt-it::before{content:"";position:absolute;left:-1.75rem;top:1.6rem;width:11px;height:11px;margin-left:-5px;border:1px solid #fff;background:#000;transition:background .3s ease}
.jt-it.on::before{background:#fff}
.jt-card{padding:1.6rem;background:#0a0a0d;border:1px solid rgba(255,255,255,.2)}
.jt-card:hover{border-color:#fff}
.jt-range{margin:0 0 .5rem;color:#8d90a0;font:400 .85rem 'Inter',sans-serif}
.jt-card h3{margin:0;color:#fff;font:600 clamp(1.2rem,2.6vw,1.6rem)/1.25 'Space Grotesk','Inter',sans-serif}
.jt-course{margin:.4rem 0 1.2rem;color:#b4b7c4;font:400 .92rem/1.5 'Inter',sans-serif}
.jt-ev{padding:.9rem 0;border-top:1px solid rgba(255,255,255,.14)}
.jt-meta{margin:0 0 .35rem;color:#8d90a0;font:400 .8rem 'Inter',sans-serif}
.jt-t{margin:0 0 .25rem;color:#fff;font:500 .98rem/1.4 'Inter',sans-serif}
.jt-cert{margin-top:.5rem;padding:0 0 1px;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.5);color:#fff;font:500 .84rem 'Inter',sans-serif;cursor:pointer}
.jt-cert:hover{border-color:#fff}

.jc-grp{margin-bottom:2.2rem}
.jc-lab{display:flex;align-items:baseline;gap:.8rem;margin:0 0 1rem;color:#fff;font:600 1.15rem 'Space Grotesk','Inter',sans-serif}
.jc-lab small{color:#8d90a0;font:400 .82rem 'Inter',sans-serif}
.jc-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1rem}
.jc{display:block;padding:.6rem;background:#0a0a0d;border:1px solid rgba(255,255,255,.2);color:#fff;text-align:left;cursor:pointer;font:inherit}
.jc:hover,.jc:focus-visible{border-color:#fff;outline:none}
.jc img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;object-position:top;background:#fff}
.jc-t{display:block;padding:.7rem .2rem .2rem;font:500 .86rem/1.3 'Inter',sans-serif}

.tq{padding:0 0 1rem}
.tq-stage{position:relative;height:var(--h,360px);perspective:1600px;touch-action:pan-y;outline:none}
.tq-c{position:absolute;left:50%;top:0;width:min(640px,84vw);z-index:calc(10 - var(--a,0));transform:translateX(-50%) translateX(calc(var(--o,0)*62%)) translateZ(calc(var(--a,0)*-160px)) rotateY(calc(var(--o,0)*-28deg));opacity:calc(1 - var(--a,0)*.55);pointer-events:auto;cursor:pointer;transition:transform .6s cubic-bezier(.16,1,.3,1),opacity .5s ease}
.tq-c.on{cursor:default}
.tq-c.far{pointer-events:none}
.tq-in{padding:clamp(1.4rem,3vw,2.2rem);background:#0a0a0d;border:1px solid rgba(255,255,255,.28)}
.tq-c.on .tq-in{border-color:#fff}
.tq-text{margin:0 0 1.4rem;color:#fff;font:500 clamp(1.02rem,2.1vw,1.45rem)/1.5 'Inter',sans-serif}
.tq-name{margin:0;color:#fff;font:600 1rem 'Space Grotesk','Inter',sans-serif}
.tq-role{margin:.2rem 0 0;color:#8d90a0;font:400 .84rem 'Inter',sans-serif}
.tq-ctl{display:flex;align-items:center;justify-content:center;gap:1.2rem;margin-top:1.6rem}
.tq-btn{padding:.5rem 1.1rem;background:none;border:1px solid rgba(255,255,255,.4);color:#fff;font:500 .86rem 'Inter',sans-serif;cursor:pointer}
.tq-btn:hover:not(:disabled){background:#fff;color:#000}
.tq-btn:disabled{opacity:.3;cursor:default}
.tq-dots{display:flex;gap:.5rem}
.tq-dots button{width:9px;height:9px;padding:0;background:none;border:1px solid #fff;border-radius:50%;cursor:pointer}
.tq-dots button[aria-current="true"]{background:#fff}

@media (max-width:760px){
  .jt{padding-left:1.7rem}
  .jt-it::before{left:-1.25rem}
  .jt-card{padding:1.2rem}
  .jc-row{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:.8rem;margin:0 calc(-1 * clamp(1rem,4vw,2rem));padding:0 clamp(1rem,4vw,2rem) .6rem}
  .jc{flex:0 0 64%;scroll-snap-align:start}
  .tq-c{width:82vw;transform:translateX(-50%) translateX(calc(var(--o,0)*54%)) translateZ(calc(var(--a,0)*-120px)) rotateY(calc(var(--o,0)*-18deg))}
}

@media (prefers-reduced-motion:reduce){
  [data-tilt],.tq-c,.jt-it::before{transition:none}
}

.jx,.pj,.stk{width:100%;min-width:0;box-sizing:border-box}
.jc-grp,.jc-row,.tq,.jt{min-width:0;max-width:100%;box-sizing:border-box}
#certificates,#education,#testimonials,#projects,#expertise{overflow-x:clip}
@media (max-width:760px){
  .jc-row{margin:0;padding:0 0 .6rem;width:100%}
  .jc{flex:0 0 min(64%,240px)}
}

.jc-wrap{position:relative;overflow:hidden!important;margin:0!important;padding:.8rem 0!important;width:100%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent);mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent)}
.jc-track{display:flex!important;gap:1rem;width:max-content;touch-action:pan-y;cursor:grab}
.jc-track.dragging{cursor:grabbing}
.jc-track .jc{flex:0 0 auto;width:230px;user-select:none;-webkit-user-select:none}
.jc-wrap.jc-static{overflow-x:auto!important;-webkit-mask-image:none;mask-image:none}
.jc-wrap.jc-static .jc-track{width:max-content}
@media (max-width:760px){
  .jc-track .jc{width:172px}
  .jc-track{gap:.8rem}
}
