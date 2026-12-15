// Count confirmed work separately from attempts. Context lasts for one game visit.
let lastCompleted = 'none';
let completions = 0;
let ready = false;
let engaged = false;
const categories = new Set();
const jobFor = {
  scan:'scanning', pack:'packing', load:'inbound', drop:'loading', dispatch:'dispatch',
  wash:'washing', lift:'forklift', lookup:'product_lookup', stock:'inventory',
  returns:'returns', staff:'staff_management', dock1:'loading', dock2:'loading'
};

let level=-1, secondsPlayed=0, nicknameType='random';
export function properties(type,avatar,outfit){
  nicknameType=type;
  window.gtag?.('set','user_properties',{
    profile_type:'guest',nickname_type:type,
    avatar_customized:avatar?'yes':'no',outfit_customized:outfit?'yes':'no'
  });
}
function advance(){
  if(!ready)return;
  const active=secondsPlayed+Math.floor(accumulated/1000);
  const next=!started?0:!completions?1:categories.size<3?2:
    active<90||shipped<1?3:active<180||shipped<5?4:5;
  while(level<next){
    ++level;
    track('engagement_level_up',{engagement_level:'level_'+level,
      active_seconds:active,unique_job_count:categories.size,completed_tasks:completions,
      boxes_shipped:shipped,nickname_type:nicknameType});
  }
}
export function track(name, params = {}) {
  window.gtag?.('event', name, {nickname_type:nicknameType,...params});
}
export function gameReady() {
  if (!ready) { ready = true; track('game_ready'); advance(); if (pendingInput) playInput(); }
}
export function jobEvent(name, action) {
  const job = jobFor[action];
  if (!job) return;

  track(name, {job_type:job, work_action:action});
  if (name !== 'job_complete') return;
  lastCompleted = job;
  completions++;
  if (completions === 1) track('first_job_complete', {job_type:job, work_action:action});
  categories.add(job); accrue(performance.now());advance();
  if (!engaged && completions >= 2) {
    engaged = true;
    track('game_high_engagement', {job_type:job, engagement_path:categories.size > 1 ? 'multi_job' : 'repeat_job'});
  }
}
export function applyEvent(name, placement) {
  accrue(performance.now());advance();
  track(name, {engagement_level:level<0?'before_ready':'level_'+level,nickname_type:nicknameType,cta_placement:placement, job_type:lastCompleted, completed_tasks:completions,
    boxes_at_cta: shipped, shipment_band: band(shipped)});
}
const viewed = new Set();
const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  for (const entry of entries) {
    const placement = entry.target.dataset.apply;
    if (entry.intersectionRatio < .5 || document.hidden || viewed.has(placement)) continue;
    // The modal covers the sidebar until dismissed.
    if (placement === 'sidebar' && document.querySelector('dialog[open]')) continue;
    viewed.add(placement);
    applyEvent('apply_cta_view', placement);
    observer.unobserve(entry.target);
  }
}, {threshold:.5});
export function watchApply(link) {
  if (observer && link && !viewed.has(link.dataset.apply)) {
    observer.unobserve(link);
    observer.observe(link);
  }
}
function clicked(event) {
  const link = event.target.closest?.('a[data-apply]');
  if (link && (event.type === 'click' || event.button === 1)) {
    applyEvent('apply_click', link.dataset.apply);
  }
}
document.addEventListener('click', clicked, true);
document.addEventListener('auxclick', clicked, true);

// Report only newly elapsed foreground time, including the last partial interval.
let visibleSince = document.hidden ? null : performance.now();
let remainderMs = 0;
function flushTime() {
  if (visibleSince === null) return;
  const now = performance.now();
  remainderMs += now - visibleSince;
  visibleSince = now;
  const seconds = Math.floor(remainderMs / 1000);
  remainderMs -= seconds * 1000;
  if (seconds) track('game_stay', {visible_seconds:seconds});
}
function pauseTime() { flushTime(); visibleSince = null; }
function resumeTime() {
  if (!document.hidden && visibleSince === null) visibleSince = performance.now();
}
setInterval(flushTime, 60000);
document.addEventListener('visibilitychange', () => document.hidden ? pauseTime() : resumeTime());
window.addEventListener('pagehide', pauseTime);
window.addEventListener('pageshow', resumeTime);


// One visit = one page load. Count confirmed personal loads only.
let shipped = 0;
function band(n) {
  return n >= 20 ? 'boxes_20_plus' : n >= 10 ? 'boxes_10_19' :
    n >= 4 ? 'boxes_4_9' : n >= 1 ? 'boxes_1_3' : 'boxes_0';
}
export function recordShipment(quantity) {
  const previous = band(shipped);
  shipped += quantity; accrue(performance.now());advance();
  track('boxes_shipped', {box_count:quantity, work_action:'drop', job_type:'loading'});
  if (band(shipped) !== previous) track('shipment_milestone', {shipment_band:band(shipped)});
}

// Only foreground seconds within 30s of a recognized gameplay input.
let pendingInput = false, started = false, cursor = null, until = 0, accumulated = 0;
function accrue(now) {
  if (cursor === null) return;
  accumulated += Math.max(0, Math.min(now, until) - cursor);
  cursor = now < until ? now : null;
}
function reportActive() {
  accrue(performance.now());
  const seconds = Math.floor(accumulated / 1000);
  if (seconds) {
    accumulated -= seconds * 1000; secondsPlayed+=seconds;advance();
    track('game_play_time', {play_seconds:seconds});
  }
}
export function playInput() {
  if (document.hidden) return;
  if (!ready) { pendingInput = true; return; }
  if (!started) { started = true; track('game_start'); advance(); }
  const now = performance.now();
  accrue(now);
  cursor = now;
  until = now + 30000;
}
function stopActive() {
  pendingInput = false;
  reportActive();
  cursor = null;
}
setInterval(reportActive, 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopActive(); });
window.addEventListener('pagehide', stopActive);


// Resolve thresholds even between the existing 30-second time reports.
setInterval(()=>{if(level>=3&&level<5&&cursor!==null){accrue(performance.now());advance()}},1000);
