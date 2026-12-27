import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { NavigationError } from '@angular/router';

const KEY = 'mst.reload';

/**
 * Po wgraniu nowej wersji otwarta wcześniej karta szuka plików, których już nie ma.
 * Wtedy otwieramy wybraną stronę od nowa, najwyżej raz na 30 sekund, żeby nie wpaść w pętlę.
 */
export function reopenStalePage(error: NavigationError): void {
  const window = inject(DOCUMENT).defaultView;
  const text = String((error.error as Error | undefined)?.message ?? error.error);
  if (!window?.navigator.onLine || !/dynamically imported module|module script/i.test(text)) return;
  try {
    const last = Number(window.sessionStorage.getItem(KEY));
    if (Date.now() - last < 30_000) return;
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return;
  }
  window.location.assign(error.url);
}
