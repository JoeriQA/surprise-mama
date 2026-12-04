# Hee goade mee

Een Sinterklaas-platformspel: Anita redt Johan uit de zak van Piet. Gebouwd met React, TypeScript, Vite en Kaplay.

## Ontwikkelen

```sh
npm install
npm run dev
```

## Unit tests

De snelle, browserloze tests controleren voortgang opslaan/migreren en de geldigheid van de platformlayouts.

```sh
npm test
npm run test:watch
```

Speel de browsergame handmatig via de lokale ontwikkelserver om beweging, timing en mobiele bediening te testen.

## Online zetten (GitHub Pages)

Elke push naar `main` wordt automatisch gecontroleerd (lint, tests, build) en gepubliceerd door
[.github/workflows/deploy.yml](.github/workflows/deploy.yml). Eenmalig instellen: in de
repository op GitHub, **Settings → Pages → Source: GitHub Actions**. Het spel staat daarna op
`https://<gebruikersnaam>.github.io/<repository>/`.

Let op:

- De workflow draait bij pushes naar de branch `main`.
- GitHub Pages op een **privé**-repository vraagt een betaald GitHub-abonnement; met een gratis
  account moet de repository openbaar zijn.
- De site zelf is altijd openbaar, dus ook het nummer `Hee gaode mee.mp3` is dan voor iedereen te
  downloaden (zie [ASSETS.md](ASSETS.md)).
