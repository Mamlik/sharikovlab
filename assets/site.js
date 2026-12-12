const work = document.querySelector('.work');
const filters = work.querySelector('.filters');
const entries = [...work.querySelectorAll('.entry')];

function filterBy(section) {
  for (const entry of entries) {
    entry.hidden = section !== 'all' && entry.dataset.section !== section;
  }
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === section));
  }
}

function showWork(hash) {
  const target = entries.find(entry => '#' + entry.id === hash);
  if (!target && hash !== '#results') return;
  const section = target?.dataset.section || 'research';
  filterBy(section);
  const entry = target || entries[0];
  entry.open = true;
  const destination = target && section === 'research' ? target : work;
  destination.scrollIntoView();
  if (destination === work) work.focus({preventScroll: true});
  else entry.querySelector('summary').focus({preventScroll: true});
}

filters.hidden = false;
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  filterBy(button.dataset.filter);
  if (button.dataset.filter === 'journal') document.querySelector('#journal').open = true;
  if (button.dataset.filter === 'research') entries[0].open = true;
  history.replaceState(null, '', location.pathname + location.search);
});

// Reveal filtered entries before following direct links, including older bookmarks.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.hash !== '#results' && !entries.some(entry => '#' + entry.id === link.hash)) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  showWork(link.hash);
});
window.addEventListener('hashchange', () => {
  if (location.hash) showWork(location.hash);
  else filterBy('all');
});
if (location.hash) showWork(location.hash);

const video = document.querySelector('video');
const toggle = document.querySelector('.playback');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let enabled = !motion.matches;
let visible = false;

function syncAnimation() {
  const play = enabled && visible && !document.hidden;
  if (play) {
    video.play().catch(error => {
      if (error.name === 'AbortError') return;
      enabled = false;
      syncAnimation();
    });
  } else {
    video.pause();
  }
  toggle.setAttribute('aria-label', enabled ? 'Pause animation' : 'Play animation');
  toggle.querySelector('use').setAttribute('href', enabled ? '#pause' : '#play');
}

toggle.hidden = false;
toggle.addEventListener('click', () => {
  enabled = !enabled;
  syncAnimation();
});
motion.addEventListener('change', () => {
  enabled = !motion.matches;
  syncAnimation();
});
document.addEventListener('visibilitychange', syncAnimation);
new IntersectionObserver(([entry]) => {
  visible = entry.intersectionRatio >= 0.15;
  syncAnimation();
}, {threshold: 0.15}).observe(video);

const copyButton = document.querySelector('[data-copy-citation]');
const citation = document.querySelector('[data-citation]');
const citationText = citation.querySelector('code');
const copyStatus = document.querySelector('.copy-status');

copyButton.hidden = false;
citation.hidden = true;

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(citationText.textContent.trim());
    copyStatus.textContent = 'Copied';
  } catch {
    citation.hidden = false;
    citation.open = true;
    citation.querySelector('pre').focus();
    copyStatus.textContent = 'Select the citation to copy it.';
  }
});
