/* ===== Modern look for the Pitching Lab =====
   Reads the numbers already on the page and says what they mean. No stats are changed or added. */
(function(){
const root=document.documentElement; root.classList.add('mx'); root.dataset.mxteam='lab';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const wm=document.createElement('div'); wm.className='mx-wm'; wm.innerHTML='<img src="modern/cougars.webp" alt="">'; document.body.prepend(wm);
const SAY={k_pct:['strikes hitters out','strikeouts'],bb_pct:['throws strikes','walks'],hbp_pct:['stays off the hitter','hit batters'],avg:['hard to hit','hits allowed'],baa:['hard to hit','hits allowed'],whip:['keeps runners off base','runners on base'],era:['prevents runs','runs allowed'],fip:['','FIP'],hr9:['keeps the ball in the park','home runs'],hr_pct:['keeps the ball in the park','home runs'],slg:['limits hard hits','extra-base hits'],obp:['keeps runners off base','runners on base'],kbb_pct:['',''],fp_pct:['','free bases'],woba:['','']};
const PLAIN={ip:'Innings',era:'Runs allowed every 9 innings',fip:'Runs allowed, defense taken out',k_pct:'Hitters he strikes out',bb_pct:'Hitters he walks',kbb:'Strikeouts for each walk',strike_pct:'Pitches for strikes',whiff_pct:'Swings that miss',gb_pct:'Ground balls',avg:'What hitters do against him'};
const HIT=/hitting/.test(location.pathname);
if(HIT){ Object.assign(SAY,{k_pct:['puts the ball in play','strikeouts'],bb_pct:['works walks','drawing walks'],avg:['hits for average','batting average'],obp:['gets on base','getting on base'],slg:['hits for power','power'],iso:['hits for power','power'],hr_pct:['hits home runs','home runs'],ops:['',''],woba:['',''],sb:['steals bases','stealing'],xbh:['hits for power','power']}); Object.assign(PLAIN,{k_pct:'How often he strikes out',bb_pct:'How often he walks',avg:'Average, on base, slugging',woba:'Overall hitting',xbh:'Doubles, triples, homers',rbi:'Runs driven in',babip:'Average on balls in play',whiff_pct:'Swings that miss',gb_pct:'Ground balls'}); }
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function read(){
  if(!HIT&&window.labLevels&&window.hmPitcher){ const L=window.labLevels(window.hmPitcher()); if(!L) return null; const o={vs:'levels',rows:{}}; L.rows.forEach(x=>{ o.rows[x.k]={g:x.t>=1?1:-1,s:x.gap*(x.t>=2?2:1)}; }); return o; }
  const B=$('#v-staff [data-draw=bench],#v-staff [data-draw=hbench]'); if(!B) return null; const tab=$('.bn-tabs [aria-selected=true]',B), vs=tab?tab.textContent.trim():'';
  const out={vs,rows:{}}; $$('.bn-row:not(.bn-head)',B).forEach(r=>{ const t=$('[data-term]',r), d=$('.bn-diff',r); if(!t||!d) return; const n=parseFloat(($('.bn-diff',r).textContent.match(/[\d.]+/)||[0])[0]), base=parseFloat((($('.bn-cmp',r)||{}).textContent||'').replace('%',''))||1; out.rows[t.dataset.term]={g:d.classList.contains('good')?1:d.classList.contains('bad')?-1:0,s:Math.abs(n/base)}; }); return out;
}
function paint(){
  const H=$('#s-overview'); if(!H) return;
  const R=read(), nm=(($('.nm [data-field=name]',H)||$('.nm',H)||{}).textContent||'').trim(), meta=($('.meta',H)||{}).textContent.replace(/\s+/g,' ').trim();
  let hero=$('.mx-hero'); if(!hero){ hero=document.createElement('section'); hero.className='mx-hero'; H.parentNode.insertBefore(hero,H); H.classList.add('mx-gone'); }
  if(!nm||nm==='—') return; const g=[],b=[]; if(R) Object.entries(R.rows).sort((x,y)=>y[1].s-x[1].s).forEach(([k,v])=>{ const s=SAY[k]; if(!s) return; if(v.g>0&&s[0]&&!g.includes(s[0])) g.push(s[0]); if(v.g<0&&s[1]&&!b.includes(s[1])) b.push(s[1]); });
  const img=$('img.lab-head',H), one=g.length?g.slice(0,2).map((x,i)=>i?x:x[0].toUpperCase()+x.slice(1)).join(' and ')+'.':'Still building his case.';
  const long=Math.max(...nm.split(/\s+/).map(w=>w.length)); hero.style.setProperty('--w',long); const html=`<img class="mx-lg" src="modern/cougars.webp" alt="">${img?`<img class="mx-face" src="${img.src}" alt="">`:''}<p class="mx-date">${meta}</p><h1>${nm}</h1><p class="mx-sub">${one}</p>${b.length?`<p class="mx-fix"><b>To work on:</b> ${list(b.slice(0,2))}</p>`:''}`;
  if(hero._h!==html){ hero.innerHTML=html; hero._h=html; }
  $$('#v-staff .hm-tile').forEach(t=>{ const l=$('.lab',t); if(!l) return; const k=l.dataset.term; if(PLAIN[k]&&!$('.mx-pl',t)) l.insertAdjacentHTML('beforebegin',`<p class="mx-pl">${PLAIN[k]}</p>`); const v=R&&(R.rows[k]||(k==='kbb'&&R.rows.kbb_pct)); let e=$('.mx-tag',t); if(!e){ e=document.createElement('p'); e.className='mx-tag'; const big=$('.big',t); if(big) big.after(e); } const tx=v&&!$('.lv',t)&&/average|staff|WHAC/i.test(R.vs)?(v.g>0?'Better than ':v.g<0?'Worse than ':'About the same as ')+(R.vs==='WHAC'?'the WHAC':R.vs==='Cleary staff'?'our staff':'average'):''; if(e.textContent!==tx) e.textContent=tx; e.className='mx-tag '+(v?v.g>0?'ok':v.g<0?'bad':'':''); e.hidden=!tx; });
  const s=$('#v-staff .hm-sample'); if(s){ const t=s.textContent, q=t.replace(/his strikeout rate is real \(\d+% of the sample it needs\)/,'you can trust his strikeout numbers').replace(/his walk rate is real \(\d+% of the sample it needs\)/,'you can trust his walk numbers').replace(/his walk rate is (\d+)% of the way there/,(m,n)=>n>85?'his walk numbers are almost there':'his walk numbers need more innings').replace(/his strikeout rate is (\d+)% of the way there/,'his strikeout numbers need more innings'); if(q!==t) s.textContent=q; }
}
let tm; const later=()=>{ clearTimeout(tm); tm=setTimeout(paint,60); };
[800,1800,3500].forEach(t=>setTimeout(paint,t)); const v=$('#v-staff'); if(v) new MutationObserver(later).observe(v,{childList:true,subtree:true,characterData:true}); later();
})();
