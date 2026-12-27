import { Component, inject, signal, DOCUMENT } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/config/site.config';

interface Topic {
  name: string;
  text: string;
  subject: string;
  /** Gotowy początek wiadomości, żeby od razu były w niej potrzebne informacje. */
  body: string[];
  link?: { path: string; fragment?: string; label: string };
}

@Component({
  selector: 'app-contact',
  imports: [RouterLink],
  template: `
    <div class="page max-w-4xl">
      <h1 class="text-3xl leading-tight sm:text-4xl">Kontakt</h1>
      @if (site.email; as email) {
        <p class="mt-3 max-w-2xl text-lg">
          Najszybciej załatwisz sprawę mailem. Wybierz temat niżej, a przygotujemy początek
          wiadomości.
        </p>
        <section class="panel mt-6" aria-labelledby="dane">
          <h2 id="dane" class="sr-only">Dane kontaktowe</h2>
          <dl class="space-y-4">
            <div>
              <dt class="text-muted text-sm">E-mail</dt>
              <dd class="flex flex-wrap items-center gap-x-4 gap-y-2">
                <a
                  [href]="'mailto:' + email"
                  class="text-accent text-lg font-semibold wrap-anywhere underline"
                  >{{ email }}</a
                >
                <button type="button" class="btn" (click)="copy(email)">
                  {{ copied() ? 'Skopiowano' : 'Kopiuj adres' }}
                </button>
                <span class="sr-only" role="status">{{ copied() ? 'Skopiowano adres' : '' }}</span>
              </dd>
            </div>
            @if (site.phone; as phone) {
              <div>
                <dt class="text-muted text-sm">Telefon</dt>
                <dd>
                  <a
                    [href]="'tel:' + phone.replaceAll(' ', '')"
                    class="text-accent text-lg font-semibold underline"
                    >{{ phone }}</a
                  >
                </dd>
              </div>
            }
            @if (site.operator; as operator) {
              <div>
                <dt class="text-muted text-sm">Właściciel serwisu i adres do listów</dt>
                <dd class="wrap-anywhere">{{ operator }}</dd>
              </div>
            }
          </dl>
        </section>
      } @else {
        <p class="bg-warn-soft text-warn mt-5 rounded-md p-4">
          Adres e-mail i telefon pojawią się tu przed startem sprzedaży. Na razie sprawdź odpowiedzi
          poniżej.
        </p>
      }

      <section class="mt-10" aria-labelledby="tematy">
        <h2 id="tematy" class="text-2xl">W jakiej sprawie?</h2>
        <ul class="divide-line border-line mt-4 divide-y border-y">
          @for (t of topics; track t.name) {
            <li class="gap-8 py-5 sm:flex sm:items-start sm:justify-between">
              <div class="max-w-xl">
                <h3 class="text-lg">{{ t.name }}</h3>
                <p class="mt-1 leading-relaxed">{{ t.text }}</p>
                @if (t.link; as l) {
                  <a
                    [routerLink]="l.path"
                    [fragment]="l.fragment"
                    class="text-accent inline-flex min-h-11 items-center underline"
                    >{{ l.label }}</a
                  >
                }
              </div>
              @if (site.email) {
                <a
                  [href]="mail(t)"
                  class="btn mt-2 shrink-0 sm:mt-0"
                  [attr.aria-label]="'Napisz: ' + t.name"
                  >Napisz</a
                >
              }
            </li>
          }
        </ul>
      </section>

      <section class="block-lead mt-10" aria-labelledby="nabor">
        <h2 id="nabor" class="text-lg">To nie jest kontakt do Policji</h2>
        <p class="mt-2">
          Jesteśmy prywatnym serwisem. Nie przyjmujemy dokumentów i nie znamy statusu Twojego
          podania. W tych sprawach dzwoń do jednostki, w której składasz dokumenty.
        </p>
        <a
          routerLink="/nabor-do-policji-wojewodztwa"
          class="inline-flex min-h-11 items-center underline"
          >Znajdź swoją komendę</a
        >
        <p>Gdy ktoś jest w niebezpieczeństwie, dzwoń pod <a href="tel:112">112</a>.</p>
      </section>
    </div>
  `,
})
export class ContactComponent {
  private readonly document = inject(DOCUMENT);
  protected readonly site = SITE;
  protected readonly copied = signal(false);
  protected readonly topics: Topic[] = [
    {
      name: 'Konto i logowanie',
      text: 'Nie przyszedł link, nie pamiętasz hasła albo link wygasł? Zwykle pomaga jedna z gotowych odpowiedzi.',
      subject: 'Konto i logowanie',
      body: ['Adres e-mail konta:', 'Co się dzieje:'],
      link: { path: '/pomoc', fragment: 'logowanie', label: 'Pomoc z logowaniem' },
    },
    {
      name: 'Płatność i zwrot',
      text: 'W ciągu 14 dni od zakupu odstąpisz od umowy jednym przyciskiem na stronie konta. Pisz, gdy płatność przeszła, a PRO nie działa.',
      subject: 'Płatność i PRO',
      body: ['Adres e-mail konta:', 'Data zakupu:', 'Co się dzieje:'],
      link: { path: '/konto', label: 'Otwórz konto' },
    },
    {
      name: 'Reklamacja',
      text: 'Napisz, co nie działa, od kiedy i czego oczekujesz. Odpowiemy w ciągu 14 dni.',
      subject: 'Reklamacja',
      body: ['Adres e-mail konta:', 'Co nie działa i od kiedy:', 'Czego oczekuję:'],
      link: { path: '/regulamin', fragment: 'reklamacje', label: 'Zasady reklamacji' },
    },
    {
      name: 'Błąd w pytaniu lub poradniku',
      text: 'Wklej treść pytania albo adres strony. Jeśli masz źródło, dodaj je. Sprawdzimy i poprawimy.',
      subject: 'Błąd w treści',
      body: ['Pytanie lub adres strony:', 'Co jest nie tak:', 'Źródło, jeśli je mam:'],
      link: { path: '/metodologia', label: 'Skąd bierzemy informacje' },
    },
    {
      name: 'Dane osobowe',
      text: 'Możesz poprosić o kopię, poprawienie lub usunięcie danych. Napisz z adresu przypisanego do konta. Odpowiemy najpóźniej w ciągu miesiąca.',
      subject: 'Dane osobowe',
      body: ['Czego dotyczy prośba:'],
      link: { path: '/prywatnosc', fragment: 'prawa', label: 'Twoje prawa' },
    },
    {
      name: 'Współpraca i media',
      text: 'Masz doświadczenie w rekrutacji do służb i chcesz sprawdzać nasze teksty? Prowadzisz szkołę albo piszesz artykuł? Napisz kilka zdań o sobie.',
      subject: 'Współpraca',
      body: [],
    },
  ];

  protected mail(t: Topic): string {
    const body = t.body.map((line) => `${line} \r\n`).join('\r\n');
    const query = `subject=${encodeURIComponent(`${SITE.name}: ${t.subject}`)}`;
    return `mailto:${SITE.email}?${query}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
  }

  protected async copy(email: string): Promise<void> {
    try {
      await this.document.defaultView!.navigator.clipboard.writeText(email);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      // Bez dostępu do schowka adres nadal widać obok i można go zaznaczyć.
    }
  }
}
