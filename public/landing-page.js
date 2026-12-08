/* The landing page's markup, built once and used by both the browser and the server,
   so the page a crawler or a reader without JavaScript receives is the same page. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LandingPage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LAND_MAP_NODES=[
  {id:'exp-int',name:'Integer exponents',c:0,r:0},
  {id:'poly-mult',name:'Multiplying polynomials',c:0,r:1},
  {id:'exp-rat',name:'Rational exponents',c:1,r:0},
  {id:'factoring',name:'Factoring polynomials',c:1,r:1},
  {id:'radicals',name:'Simplifying & rationalizing radicals',c:2,r:0},
  {id:'quad-factor',name:'Quadratics by factoring',c:2,r:1},
  {id:'quad-formula',name:'The quadratic formula',c:3,r:.5},
  {id:'discriminant',name:'The discriminant',c:4,r:.5}
];
const LAND_MAP_EDGES=[['exp-int','exp-rat'],['exp-rat','radicals'],['poly-mult','factoring'],['factoring','quad-factor'],['radicals','quad-formula'],['quad-factor','quad-formula'],['quad-formula','discriminant']];
function landWrapText(text,max){
  const lines=[];let cur='';
  for(const word of text.split(' ')){
    if(!cur||(cur+' '+word).length<=max)cur=cur?cur+' '+word:word;
    else{lines.push(cur);cur=word}
  }
  if(cur)lines.push(cur);
  return lines;
}
function landMap(){
  const W=208,H=84,X=[0,258,516,774,1032],Y={0:0,1:168,0.5:84};
  const pos=id=>{const n=LAND_MAP_NODES.find(k=>k.id===id);return{x:X[n.c],y:Y[n.r]}};
  let edges='';
  for(const [a,b] of LAND_MAP_EDGES){
    const p=pos(a),q=pos(b),x1=p.x+W,y1=p.y+H/2,x2=q.x-9,y2=q.y+H/2;
    if(Math.abs(y1-y2)<1)edges+=`<path class="lm-edge" d="M${x1} ${y1}H${x2}"/>`;
    else{const mx=x1+(x2-x1)/2;edges+=`<path class="lm-edge" d="M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"/>`}
    edges+=`<path class="lm-cap" d="M${x2} ${y2-4}L${x2+6} ${y2}L${x2} ${y2+4}"/>`;
  }
  let nodes='';
  for(const n of LAND_MAP_NODES){
    const p=pos(n.id),lines=landWrapText(n.name,21),top=p.y+(H-lines.length*18)/2+13;
    const tsp=lines.map((l,i)=>`<tspan x="${p.x+14}" y="${top+i*18}">${esc(l)}</tspan>`).join('');
    nodes+=`<g><rect class="lm-node${n.id==='quad-formula'?' is-key':''}" x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="6"/><text class="lm-node-t">${tsp}</text></g>`;
  }
  const svg=`<svg class="lmap-svg" viewBox="0 0 1240 252" role="img" aria-labelledby="lmapTitle"><title id="lmapTitle">The algebra course's prerequisite map, from integer exponents to the discriminant</title>${edges}${nodes}</svg>`+landMapTall();
  return svg;
}
function landMapTall(){
  const W=152,H=50,GAP=16,ROW=[0,92,184],KEY={x:55,y:286,w:210,h:50},END={x:55,y:376,w:210,h:50};
  const box={};
  [['exp-int',0,0],['poly-mult',1,0],['exp-rat',0,1],['factoring',1,1],['radicals',0,2],['quad-factor',1,2]].forEach(([id,c,r])=>{
    box[id]={x:c*(W+GAP),y:ROW[r],w:W,h:H};
  });
  box['quad-formula']=KEY;box['discriminant']=END;
  const mid=n=>[box[n].x+box[n].w/2,box[n].y+box[n].h];
  const top=n=>[box[n].x+box[n].w/2,box[n].y];
  let paths='';
  for(const [a,b] of [['exp-int','exp-rat'],['exp-rat','radicals'],['poly-mult','factoring'],['factoring','quad-factor']]){
    const [x1,y1]=mid(a),[x2,y2]=top(b);
    paths+=`<path class="lm-edge" d="M${x1} ${y1}V${y2-9}"/><path class="lm-cap" d="M${x1-4} ${y2-9}L${x1} ${y2-2}L${x1+4} ${y2-9}"/>`;
  }
  const kx=KEY.x+KEY.w/2;
  for(const id of ['radicals','quad-factor']){
    const sx=box[id].x+box[id].w/2,sy=box[id].y+box[id].h;
    paths+=`<path class="lm-edge" d="M${sx} ${sy}C${sx} ${sy+24} ${kx} ${KEY.y-26} ${kx} ${KEY.y-9}"/>`;
  }
  paths+=`<path class="lm-edge" d="M${kx} ${KEY.y+KEY.h}V${END.y-9}"/><path class="lm-cap" d="M${kx-4} ${END.y-9}L${kx} ${END.y-2}L${kx+4} ${END.y-9}"/>`;
  let nodes='';
  for(const n of LAND_MAP_NODES){
    const b=box[n.id],lines=landWrapText(n.name,b.w>200?26:19),key=n.id==='quad-formula';
    const base=b.y+(b.h-lines.length*15)/2+11;
    const tsp=lines.map((l,i)=>`<tspan x="${b.x+11}" y="${base+i*15}">${esc(l)}</tspan>`).join('');
    nodes+=`<g><rect class="lm-node${key?' is-key':''}" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="5"/><text class="lm-node-t lm-node-t--tall">${tsp}</text></g>`;
  }
  return `<svg class="lmap-svg lmap-svg--tall" viewBox="0 0 320 426" role="img" aria-labelledby="lmapTallTitle"><title id="lmapTallTitle">The algebra course's prerequisite map, from integer exponents to the discriminant</title>${paths}${nodes}</svg>`;
}
function html(opts){
  const registrationOpen=(opts&&opts.registrationOpen!==undefined)?!!opts.registrationOpen:true;
  // Links, not buttons: without JavaScript they still open the sign-in / create-account form
  // (the app reads #login and #register on start, and the click handler takes over with JavaScript).
  const primary=registrationOpen?'<a class="lbtn" href="#register" data-auth="register">Create account</a>':'<a class="lbtn" href="#login" data-auth="login">Sign in</a>';
  const quiet=registrationOpen?'<a class="lbtn-text" href="#login" data-auth="login">Sign in</a>':'';
  const joinNote=registrationOpen?'':'<p class="lfluency">New accounts are closed on this server. Sign in if you already have one.</p>';
  return `<section class="lhero">
      <div class="lwrap">
        <div class="lhero-top">
          <div class="lhero-copy">
            <h1>Sharpen<br>the mind.</h1>
            <p class="lead">Mastery practice in mathematics, physics and biology, from high school to university.</p>
            <div class="actions">${primary}${quiet}<a class="lbtn-text lhero-potd" href="#potd">Try today’s problem</a><a class="lbtn-text lhero-how" href="#how">How it works</a></div>
            <p class="lhero-meaning"><span class="jp" lang="ja">研ぎ澄ます</span><span class="gloss">Togisumasu means “to sharpen the mind.”</span></p>
          </div>
        </div>
        <figure class="lmap-fig">
          <div class="lmap-frame">${landMap()}</div>
          <figcaption>Part of the algebra course. A correct answer strengthens the ideas it rests on, and the seal marks where the two chains meet.</figcaption>
        </figure>
      </div>
    </section>
    <section class="lsec lsec--potd potd" id="potd" aria-labelledby="potdH">
      <div class="lwrap">
        <h2 id="potdH">Try today’s problem.</h2>
        <p class="lbody">A real Grade 12 past-paper question, the same for everyone, with no account needed. You get one try a day.</p>
        <div id="potdHost" class="potd-host"><p class="gnote">Today’s problem needs JavaScript.${registrationOpen?' <a href="#register" data-auth="register">Create an account</a> to start practising.':''}</p></div>
      </div>
    </section>
    <section class="lsec lsec--wide" id="how">
      <div class="lwrap lsplit">
        <div class="lsplit-head">
          <h2>One idea at a time.</h2>
          <p class="lbody">Topics are taught in short stages. Read the idea, follow a worked example, then try it yourself.</p>
          <p class="laside">An optional diagnostic at the start lets you skip what you already know.</p>
        </div>
        <div class="lsplit-body">
          <figure class="lpaper lex" aria-labelledby="lexTitle">
            <div class="lex-q" id="lexTitle">Expand and simplify $(x+2)(x-3)$</div>
            <div class="lex-rule" role="presentation"></div>
            <ol class="lex-steps">
              <li>Multiply each term: $x^2-3x+2x-6$.</li>
              <li>Combine like terms: $x^2-x-6$.</li>
            </ol>
            <div class="lex-answer"><span>Answer</span> $x^2-x-6$</div>
            <figcaption class="lex-cap">Multiplying polynomials, from the algebra course.</figcaption>
          </figure>
        </div>
      </div>
    </section>
    <section class="lsec">
      <div class="lwrap lwork">
        <div class="lwork-head">
          <h2>Useful work, every day.</h2>
          <p class="lbody">Each day has an XP goal, and more credit goes to useful work:</p>
          <p class="lgoal"><b>30 XP</b> a day by default; choose 20, 45 or 60.</p>
        </div>
        <div class="lwork-body">
          <ul class="lkinds">
            <li>New ideas</li>
            <li>Repairs</li>
            <li>Due reviews</li>
            <li>Exam questions</li>
          </ul>
          <p class="lfluency">The path prefers the topics that carry the most marks in the exam.</p>
        </div>
      </div>
    </section>
    <section class="lsec lsec--tight">
      <div class="lwrap">
        <h2 class="lsay">Ideas come back just as they start to fade.</h2>
        <dl class="lgap">
          <div><dt>The gap grows</dt><dd>You answer surely and quickly.</dd></div>
          <div><dt>The gap shrinks</dt><dd>You hesitate, need a hint, or miss.</dd></div>
        </dl>
        <p class="lfluency">Mixed review can include a short timed fluency round.</p>
      </div>
    </section>
    <section class="lclose">
      <div class="lwrap">
        <h2>Come back to the same page tomorrow.</h2>
        <p>Your progress is private, your pace is yours, and the work gets clearer each time.</p>
        <div class="actions">${primary}${quiet}</div>
        ${joinNote}
      </div>
    </section>
    <footer class="lfoot">
      <div class="lwrap">
        <span class="mk"><span class="glyph" aria-hidden="true">研</span>Togisumasu</span>
        <span class="jp" lang="ja">研ぎ澄ます</span>
      </div>
    </footer>`;
}

  return { html: html };
});
