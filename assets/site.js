// Open the linked item, or the first entry when linking to a section.
function revealEntry(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  if (target.matches('details.entry')) target.open = true;
  if (target.matches('.work')) target.querySelector('details.entry').open = true;
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    revealEntry(link.hash);
  }
});
window.addEventListener('hashchange', () => revealEntry(location.hash));
if (location.hash) revealEntry(location.hash);

for (const button of document.querySelectorAll('[data-copy-citation]')) {
  const entry = button.closest('.entry');
  const citation = entry.querySelector('[data-citation]');
  const status = entry.querySelector('.copy-status');
  button.hidden = false;
  citation.hidden = true;

  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(citation.querySelector('code').textContent.trim());
      status.textContent = 'Copied';
    } catch {
      citation.hidden = false;
      citation.open = true;
      citation.querySelector('pre').focus();
      status.textContent = 'Select the citation to copy it.';
    }
  });
}
