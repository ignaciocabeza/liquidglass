// On an example page the header takes the app's ground, so the header and the app read as one:
// it follows the app's tone, live (the control center changes it). Apps that render in the
// browser only (client:only) appear after this runs, so it waits for them.
import { refreshTheme } from '@ignaciocabeza/liquidglass';

const head = document.querySelector<HTMLElement>('body.full .site-head');

function follow(app: HTMLElement): void {
  if (!head) return;
  const copy = (): void => {
    const tone = app.dataset.tone;
    if (tone) head.dataset.tone = tone;
    else delete head.dataset.tone;
    // The header's glass reads its colours from the header: tell it they changed.
    refreshTheme();
  };
  copy();
  new MutationObserver(copy).observe(app, { attributes: true, attributeFilter: ['data-tone'] });
}

if (head) {
  const app = document.querySelector<HTMLElement>('.app');
  if (app) follow(app);
  else {
    const wait = new MutationObserver(() => {
      const found = document.querySelector<HTMLElement>('.app');
      if (!found) return;
      wait.disconnect();
      follow(found);
    });
    wait.observe(document.body, { childList: true, subtree: true });
  }
}
