import { DOCUMENT, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SITE } from '../config/site.config';

export interface Seo {
  title: string;
  description: string;
  published?: string;
  updated?: string;
  /** Adresy źródeł artykułu. */
  citations?: string[];
  /** Własny obrazek do udostępniania, ścieżka od „/”. */
  image?: string;
  /** Okruszki od strony głównej, bez niej samej. */
  trail?: { name: string; path: string }[];
}

/** Tytuł, opis, adres kanoniczny i dane strukturalne z `data.seo` trasy. Reszta stron: noindex. */
@Injectable()
export class SeoStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly origin = isPlatformServer(inject(PLATFORM_ID))
    ? SITE.url
    : this.document.location.origin;

  override updateTitle(state: RouterStateSnapshot): void {
    let route: ActivatedRouteSnapshot = state.root;
    while (route.firstChild) route = route.firstChild;
    const seo = route.data['seo'] as Seo | undefined;
    const name = seo?.title ?? this.buildTitle(state) ?? SITE.name;
    this.title.setTitle(name.length > 45 || name === SITE.name ? name : `${name} | ${SITE.name}`);
    this.meta.updateTag({ name: 'robots', content: seo ? 'index,follow' : 'noindex' });

    const url = this.origin + state.url.split(/[?#]/)[0];
    const tags: Record<string, string> = seo
      ? {
          'og:type': seo.updated ? 'article' : 'website',
          'og:site_name': SITE.name,
          'og:locale': 'pl_PL',
          'og:title': seo.title,
          'og:description': seo.description,
          'og:url': url,
          'og:image': this.origin + (seo.image ?? '/og.png'),
        }
      : {};
    for (const key of ['type', 'site_name', 'locale', 'title', 'description', 'url', 'image']) {
      const property = `og:${key}`;
      if (tags[property]) this.meta.updateTag({ property, content: tags[property] });
      else this.meta.removeTag(`property="${property}"`);
    }
    if (seo) this.meta.updateTag({ name: 'description', content: seo.description });
    else this.meta.removeTag('name="description"');

    this.element(
      'link',
      'canonical',
      seo &&
        ((el) => {
          el.setAttribute('rel', 'canonical');
          el.setAttribute('href', url);
        }),
    );
    this.element(
      'script',
      'ld',
      seo &&
        ((el) => {
          el.setAttribute('type', 'application/ld+json');
          // „<” zakodowane, żeby treść nigdy nie zamknęła znacznika.
          el.textContent = JSON.stringify(this.schema(seo, url)).replaceAll('<', '\\u003c');
        }),
    );
  }

  private schema(seo: Seo, url: string): unknown {
    const org = {
      '@type': 'Organization',
      name: SITE.name,
      url: this.origin,
      logo: this.origin + '/icons/512.png',
      publishingPrinciples: this.origin + '/o-nas',
      sameAs: [SITE.tiktok],
    };
    const main = seo.updated
      ? {
          '@type': 'Article',
          headline: seo.title,
          description: seo.description,
          dateModified: seo.updated,
          datePublished: seo.published ?? seo.updated,
          inLanguage: 'pl',
          image: this.origin + (seo.image ?? '/og.png'),
          mainEntityOfPage: url,
          author: { ...org, url: this.origin + '/o-nas' },
          publisher: org,
          citation: seo.citations,
        }
      : {
          '@type': 'WebPage',
          name: seo.title,
          description: seo.description,
          url,
          inLanguage: 'pl',
        };
    const crumbs = [{ name: 'Start', path: '/' }, ...(seo.trail ?? [])];
    return {
      '@context': 'https://schema.org',
      '@graph': [
        main,
        // Nazwa serwisu, którą Google pokazuje nad wynikiem. Bierze ją tylko ze strony głównej.
        ...(seo.trail?.length
          ? []
          : [
              {
                '@type': 'WebSite',
                name: SITE.name,
                alternateName: 'Kurs do Policji',
                url: this.origin + '/',
                publisher: org,
              },
            ]),
        {
          '@type': 'BreadcrumbList',
          itemListElement: crumbs.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: c.name,
            item: this.origin + c.path,
          })),
        },
      ],
    };
  }

  private element(tag: string, key: string, fill: ((el: Element) => void) | undefined): void {
    const found = this.document.head.querySelector(`[data-seo="${key}"]`);
    if (!fill) {
      found?.remove();
      return;
    }
    const el = found ?? this.document.createElement(tag);
    el.setAttribute('data-seo', key);
    fill(el);
    if (!found) this.document.head.appendChild(el);
  }
}
