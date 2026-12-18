// Skeleton placeholders, used sparingly: only media that arrives after the page (images, the demo
// videos). A .media-frame shows a soft placeholder until its media can be shown, then the media
// fades in. Text is in the HTML already and never gets one. Without JS nothing is hidden.
// The blog does the same (blog-source: assets/js/media.js). Keep the two in sync.
export function initMedia() {
  for (const frame of document.querySelectorAll<HTMLElement>('.media-frame')) {
    const media = frame.querySelector<HTMLImageElement | HTMLVideoElement>('img, video');
    if (!media) continue;
    const ready = () => frame.classList.add('is-ready');
    if (media instanceof HTMLImageElement) {
      if (media.complete) { ready(); continue; }
      media.addEventListener('load', ready, { once: true });
      media.addEventListener('error', ready, { once: true });
    } else {
      if (media.readyState >= 2) { ready(); continue; }
      for (const ev of ['loadeddata', 'canplay', 'error']) media.addEventListener(ev, ready, { once: true });
      // The poster is enough to show: reveal when it has loaded, even if the video waits.
      if (media.poster) {
        const img = new Image();
        img.onload = ready;
        img.src = media.poster;
      }
    }
    // Never leave media hidden behind a placeholder.
    setTimeout(ready, 4000);
    frame.classList.add('is-loading');
  }
}
