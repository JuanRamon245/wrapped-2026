import { ChangeDetectionStrategy, Component } from '@angular/core';

/** El sello del Wrapped: un corazón con ondas de sonido. */
@Component({
  selector: 'app-marca', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="var(--sello,url(#sello))" />
    <defs><linearGradient id="sello" x1="0" y1="0" x2="1" y2="1"><stop offset=".12" stop-color="#ffc46e" /><stop offset=".5" stop-color="#6f9a14" /><stop offset=".62" stop-color="#86c6ee" /><stop offset=".82" stop-color="#5637d6" /></linearGradient></defs>
    <path fill="var(--hueco,#1e1e1e)" d="M32 51C20 42 12.500 34.500 12.500 25.500 12.500 19 17.300 14.500 23 14.500c3.800 0 7 2 9 5.200 2-3.200 5.200-5.200 9-5.200 5.700 0 10.500 4.500 10.500 11C51.500 34.500 44 42 32 51z" />
    <path fill="none" stroke="var(--onda,#ffc46e)" stroke-width="3.200" stroke-linecap="round" d="M19.500 26.500c7.500-3.400 17.500-3.400 25 0M22.500 33c6-2.600 13-2.600 19 0M26 39.200c4-1.700 8-1.700 12 0" /></svg>`,
  styles: ':host{display:inline-block;line-height:0}svg{width:100%}',
})
export class Marca {}
