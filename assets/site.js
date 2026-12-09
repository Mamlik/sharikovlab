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
