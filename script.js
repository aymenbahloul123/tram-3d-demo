'use strict';
(() => {
  const config = window.DEMO_CONFIG;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), rotor = $('rotor'), slider = $('slider');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const normalize = n => ((n % 360) + 360) % 360;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  let angle = 0, frame = 0, drag = null, sideways = false;
  let visibleSide = 'front';
  $('demo-name').textContent = config.displayName;
  $('expiry').textContent = config.simulatedExpiry.split('-').reverse().join('-');
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.timeZone, year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  });
  function updateClock() {
    const now = new Date();
    const p = Object.fromEntries(formatter.formatToParts(now).map(x => [x.type,x.value]));
    $('clock').textContent = `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
    $('clock').dateTime = now.toISOString();
  }
  updateClock(); setInterval(updateClock, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });
  function render(value, fromSlider = false) {
    angle = value;
    const n = normalize(angle), rad = n * Math.PI / 180;
    const sin = Math.sin(rad), cos = Math.cos(rad);
    const px = config.maxParallax * sin;
    rotor.style.transform = `rotateY(${angle}deg)`;
    rotor.style.setProperty('--logo-x', `${px.toFixed(2)}px`);
    rotor.style.setProperty('--logo-y', `${(3 * Math.abs(sin)).toFixed(2)}px`);
    rotor.style.setProperty('--logo-angle', `${(sin * 7).toFixed(2)}deg`);
    rotor.style.setProperty('--shine-x', `${50 + 43 * sin}%`);
    rotor.style.setProperty('--shine-opacity', `${0.32 * Math.abs(sin)}`);
    const side = cos >= 0 ? 'front' : 'back';
    if (side !== visibleSide) {
      $('front').setAttribute('aria-hidden', String(side !== 'front'));
      $('back').setAttribute('aria-hidden', String(side !== 'back'));
      $('side-label').textContent = side === 'front' ? 'Recto' : 'Verso';
      visibleSide = side;
    }
    const displayed = fromSlider ? Number(slider.value) : Math.round(n) % 360;
    $('angle').textContent = `${displayed}°`;
    if (!fromSlider) slider.value = displayed;
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function animateTo(target) {
    stop();
    if (reduced.matches) { render(target); return; }
    const start = angle, begin = performance.now();
    const duration = clamp(Math.abs(target-start)*2.5,180,500);
    function tick(t) {
      const p = clamp((t-begin)/duration,0,1), ease = 1-(1-p)**3;
      render(start+(target-start)*ease);
      if(p<1) frame=requestAnimationFrame(tick); else frame=0;
    }
    frame=requestAnimationFrame(tick);
  }
  function coast(velocity) {
    stop();
    if (reduced.matches || Math.abs(velocity)<0.02) return;
    let last=performance.now(), start=last;
    function tick(t) {
      const dt=clamp(t-last,0,40); last=t;
      render(angle+velocity*dt);
      velocity *= config.inertia ** (dt/16.67);
      if(Math.abs(velocity)>0.015 && t-start<1300) frame=requestAnimationFrame(tick);
      else frame=0;
    }
    frame=requestAnimationFrame(tick);
  }
  const coordinate = event => sideways ? event.clientY : event.clientX;
  stage.addEventListener('pointerdown', event => {
    if (drag || (event.pointerType==='mouse' && event.button!==0)) return;
    stop(); stage.setPointerCapture(event.pointerId); stage.classList.add('dragging');
    drag={id:event.pointerId,last:coordinate(event),t:performance.now(),velocity:0};
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id!==event.pointerId) return;
    const now=performance.now(), pos=coordinate(event);
    const delta=(pos-drag.last)*config.sensitivity;
    const dt=Math.max(1,now-drag.t);
    drag.velocity=clamp(0.5*drag.velocity+0.5*delta/dt,-1.3,1.3);
    drag.last=pos; drag.t=now; render(angle+delta);
  });
  function endDrag(event, canceled=false) {
    if (!drag || event.pointerId!==drag.id) return;
    const velocity = !canceled && performance.now()-drag.t<100 ? drag.velocity : 0;
    drag=null; stage.classList.remove('dragging');
    if(stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    coast(velocity);
  }
  stage.addEventListener('pointerup', e=>endDrag(e));
  stage.addEventListener('pointercancel', e=>endDrag(e,true));
  stage.addEventListener('lostpointercapture', e=>endDrag(e,true));
  $('flip').addEventListener('click', () => animateTo(angle+180));
  $('reset').addEventListener('click', () => animateTo(Math.round(angle/360)*360));
  slider.addEventListener('input', () => { stop(); render(Number(slider.value), true); });
  stage.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key)) return;
    e.preventDefault();
    if (e.key==='Enter'||e.key===' ') animateTo(angle+180);
    else { stop(); render(angle+(['ArrowLeft','ArrowUp'].includes(e.key)?-15:15)); }
  });
  $('view').addEventListener('click', () => {
    sideways=!sideways; stop(); stage.classList.toggle('sideways',sideways);
    $('view').setAttribute('aria-pressed',String(sideways));
    $('view').textContent=sideways?'▭ Vue horizontale':'▯ Vue verticale';
    $('hint').textContent=sideways?'Glisse verticalement sur la carte pour la faire tourner.':'Glisse horizontalement sur la carte pour la faire tourner.';
  });
  render(0);
  let installEvent=null;
  const status=$('status'), installButton=$('install');
  window.addEventListener('beforeinstallprompt', event=>{
    event.preventDefault(); installEvent=event; installButton.hidden=false;
  });
  installButton.addEventListener('click', async ()=>{
    if(!installEvent)return;
    const prompt=installEvent; installEvent=null; installButton.hidden=true;
    try { await prompt.prompt(); await prompt.userChoice; } catch(e) { console.warn(e); }
  });
  window.addEventListener('appinstalled',()=>{
    installEvent=null; installButton.hidden=true;
    $('install-help').textContent='Application installée sur cet appareil.';
  });
  if(matchMedia('(display-mode: standalone)').matches) $('install-help').textContent='Mode application autonome actif.';
  function offlineStatus(){status.textContent=navigator.onLine?'Cache prêt · utilisable hors connexion.':'Mode hors connexion actif.';}
  if('serviceWorker' in navigator && window.isSecureContext){
    navigator.serviceWorker.register('./sw.js').then(async ()=>{
      await navigator.serviceWorker.ready;
      offlineStatus(); window.addEventListener('online',offlineStatus); window.addEventListener('offline',offlineStatus);
    }).catch(error=>{console.warn(error);status.textContent='Cache indisponible : vérifie l’hébergement HTTPS.';});
  } else status.textContent='Ouvre via HTTPS ou localhost pour activer le mode hors ligne.';
})();
