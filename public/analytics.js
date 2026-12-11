// Count confirmed work separately from attempts. Context lasts for one game visit.
let lastJob = 'none';
let completions = 0;
let ready = false;
let engaged = false;
const categories = new Set();
const jobFor = {
  scan:'scanning', pack:'packing', load:'inbound', drop:'loading', dispatch:'dispatch',
  wash:'washing', lift:'forklift', lookup:'product_lookup', stock:'inventory',
  returns:'returns', staff:'staff_management', dock1:'loading', dock2:'loading'
};

export function track(name, params = {}) {
  window.gtag?.('event', name, params);
}
export function gameReady() {
  if (!ready) { ready = true; track('game_ready'); }
}
export function jobEvent(name, action) {
  const job = jobFor[action];
  if (!job) return;
  if (name !== 'job_select') lastJob = job;
  track(name, {job_type:job, work_action:action});
  if (name !== 'job_complete') return;
  completions++;
  categories.add(job);
  if (!engaged && completions >= 2) {
    engaged = true;
    track('game_high_engagement', {job_type:job, engagement_path:categories.size > 1 ? 'multi_job' : 'repeat_job'});
  }
}
export function applyEvent(name, placement) {
  track(name, {cta_placement:placement, job_type:lastJob, completed_tasks:completions});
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
