import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { Store } from '@ngrx/store';
import { siteFeature } from '../state/site.state';

/** Browser tab titles like "Shop | Sun & Fern Print Co." */
@Injectable()
export class ShopTitleStrategy extends TitleStrategy {
  private title = inject(Title);
  private site = inject(Store).selectSignal(siteFeature.selectSite);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    const name = this.site()?.name ?? 'Sun & Fern Print Co.';
    this.title.setTitle(page ? `${page} | ${name}` : name);
  }
}
