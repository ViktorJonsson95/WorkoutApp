# 10 Minutes

10 Minutes är en svensk träningsapp för mobilen. Välj ett pass på 9 minuter och 40 sekunder, följ de animerade övningarna och låt timern hålla reda på arbete, vila och sidbyten.

![10 Minutes](docs/portfolio-preview.webp)

*Dagens pass, pågående styrketräning och övningsbiblioteket.*

## Så fungerar ett pass

Appen föreslår nästa pass i turordningen **Styrka A → Styrka B → Kondition**. Du kan också välja pass själv.

1. Börja med tre lugna rörelser à 20 sekunder. Uppvärmningen varierar mellan Styrka A, Styrka B och Kondition.
2. Följ nio intervaller med 40 sekunders arbete och 20 sekunders vila mellan intervallerna. Under vilan ser du nästa övning. Passet slutar direkt efter sista arbetsintervallet. Du kan gå till vila tidigare om du behöver det.
3. Betygsätt passet och avsluta eller fortsätt med ett extrapass, Bål eller Stretching.

**Bål · 5 minuter** innehåller dead bug, planka, sidoplanka på båda sidor, höftlyft, bird dog och cykelcrunch. Du har fem sekunder mellan övningarna för att byta position. Efteråt kan du välja fem minuters stretching.

I konditionspassen varierar övningarna mellan passen. Övningsbiblioteket visar rörelserna med animationer och korta svenska instruktioner.

## På mobilen

Öppna appen online första gången och lägg till den på hemskärmen. Efter att appen har sparat filerna lokalt kan du träna offline. Håll appen i förgrunden under passet.

Historiken sparas i webbläsaren på enheten. Du kan exportera den som JSON under **Inställningar**. Appen har ingen synkronisering eller importfunktion.

## Kör lokalt

Använd Node.js 24 och npm.

```sh
git clone https://github.com/ViktorJonsson95/WorkoutApp.git
cd WorkoutApp
npm ci
npm run dev
```

Öppna adressen som Vite skriver ut i terminalen.

| Kommando | Funktion |
| --- | --- |
| `npm test` | Testar bland annat intervaller, loggning och rörelser |
| `npm run build` | Typkontrollerar och bygger webbappen i `dist/` |
| `npm run preview` | Startar det färdiga bygget lokalt |

## Publicering

Välj **Settings → Pages → Source → GitHub Actions** i GitHub. Vid varje push till `main` kör [arbetsflödet](.github/workflows/deploy.yml) testerna och bygger appen. Om båda stegen lyckas publiceras `dist/` på GitHub Pages.

## Teknik

- [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) och [Vite](https://vite.dev/) för gränssnitt och bygge.
- [Lucide React](https://lucide.dev/guide/packages/lucide-react) för ikoner. Egna SVG-positioner i src/art.tsx.
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) för lokal historik. Export via inställningar. Ingen serverlagring eller återimport.
- [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API) för offlinecache efter första laddningen. Kräver HTTPS eller localhost.

## Passlogik och historik

[`src/plan.ts`](src/plan.ts) definierar övningsordning och tider. Ett slutfört grundpass flyttar rekommendationen ett steg framåt. Tillägg och avbrott lämnar turordningen orörd. Loggen sparas när du slutför eller aktivt avbryter ett pass. Om du laddar om sidan under ett pass försvinner det pågående passet.

Kontrollera på telefon att ljudsignaler fungerar med ljudbok, att skärmen förblir vaken och att appen kan öppnas i flygplansläge efter första besöket. Håll appen i förgrunden.

Från loggversion 3 sparas sets i IndexedDB och JSON-exporten när passet avslutas eller avbryts. Varje påbörjat set innehåller övning, setnummer inom övningen, planerad tid, arbetstid i hela sekunder och status. Rodd lagrar även tid per sida. Uppvärmning har exerciseId 0. Tiden följer timern och knappen för tidig vila. Appen mäter inga rörelser. Äldre loggar behåller sitt ursprungliga format.

## Kondition från loggversion 5

src/cardio.ts innehåller 26 nya varianter och rotationsordningen för 35 övningar. Behåll indexen för äldre loggar. Varje slutfört konditionspass, även tillägg, flyttar urvalet nio platser framåt. Ett avbrott påverkar inte urvalet. Golvövningarna hamnar sist. Fältet order innehåller passets faktiska ordning. Vänster och höger sida i bakåtutfall med knälyft tar 20 sekunder vardera.

## Övningsunderlag

Konditionsövningarna bygger på pass från MadFit, med egna svenska beskrivningar och illustrationer. Överlappande rörelser har slagits samman och hopp ersatts med steg.

- https://www.youtube.com/watch?v=PqqJBaE4srs
- https://www.youtube.com/watch?v=IMurdR_YaWU
- https://www.youtube.com/watch?v=QbmPxLWmWr8
- https://www.youtube.com/watch?v=WuQdMF4Ld9s
