import { Component, input } from '@angular/core';

/** PLACEHOLDER logo mark: a sun over a fern frond. */
@Component({
  selector: 'app-logo',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="#143665" />
      <circle cx="41" cy="22" r="9" fill="#e9a23b" />
      <g fill="#f5f8fc">
        <path d="M22 54 Q25 36 22 16" fill="none" stroke="#f5f8fc" stroke-width="2.4" stroke-linecap="round" />
        <ellipse cx="17" cy="44" rx="6" ry="2" transform="rotate(25 17 44)" />
        <ellipse cx="28" cy="44" rx="6" ry="2" transform="rotate(-25 28 44)" />
        <ellipse cx="17.5" cy="36" rx="5" ry="1.8" transform="rotate(28 17.5 36)" />
        <ellipse cx="28.5" cy="36" rx="5" ry="1.8" transform="rotate(-28 28.5 36)" />
        <ellipse cx="18.5" cy="28" rx="4" ry="1.5" transform="rotate(32 18.5 28)" />
        <ellipse cx="27.5" cy="28" rx="4" ry="1.5" transform="rotate(-32 27.5 28)" />
        <ellipse cx="20" cy="21" rx="3" ry="1.2" transform="rotate(35 20 21)" />
        <ellipse cx="25.5" cy="21" rx="3" ry="1.2" transform="rotate(-35 25.5 21)" />
      </g>
    </svg>
  `,
  styles: ':host { display: inline-flex; }',
})
export class Logo {
  size = input(36);
}
