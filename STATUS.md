# Status: hf-discourse-theme

Status: actief
Bijgewerkt: 2026-12-11
Volgende stap: Timo test de emoji-knop in het reactieveld op een telefoon (smal venster lukte niet in Chrome)

<!--
Status-waarden: actief | geparkeerd | afgerond
De drie regels hierboven worden door dev-overzicht.sh uitgelezen. Houd het formaat precies zo aan.
-->

## Waar staat het

- Theme v1.7.9 staat live op club.haekelfans.de (deploy-repo nocactus/haekelfans-theme op `9b4b0be`, ook zo bijgewerkt in de admin).
- De tabbladen Security en Interface (o.a. taalkeuze) in de instellingen zijn alleen zichtbaar voor beheerders: `hf-theme.gjs` zet de class `hf-admin` op `<html>`, `profile.scss` verbergt ze zonder die class. Leden zien Account, Profile, Emails en Notifications; zich zelf overal uitloggen kunnen ze niet meer (gaat via een beheerder). Moderators en leden zien het niet. De site-instelling `allow user locale` moet aan staan om een eigen taal te kunnen kiezen; de standaardtaal blijft Duits.
- De component "HF aanpassingen" staat uit (2026-12-11); alle regels stonden al in het theme of hoorden bij uitgeschakelde componenten. Live nagekeken: geen verschil.
- Het reactieveld (`HfCommentBox`) heeft een emoji-knop: de emoji-kiezer van Discourse (`discourse/components/emoji-picker`). Gekozen emoji komen als echt teken in het veld (😃, 👋🏻), via de omgedraaide `replacements` uit `pretty-text/emoji/data` (`lib/hf-emoji.js`). De server zet tekens bij het opslaan om naar emoji-afbeeldingen. Eigen forum-emoji hebben geen teken en blijven `:code:`.
- Foutmeldingen bij plaatsen: een te korte reactie (onder `min_post_length`, live 3) krijgt een eigen melding zonder serververzoek. Andere fouten tonen de melding van de server zonder voorvoegsel (`hfErrorMessage` in `hf-format.js`), ook in de composer. De melding staat onder het tekstveld.
- Plugin ongewijzigd sinds 1.1.1.
- Avatar en naam van de schrijver (tijdlijnkaart, topicweergave, berichtmodal, reacties) zijn links naar `/u/{gebruikersnaam}` met `data-user-card`: een klik opent de gebruikerskaart van Discourse, Cmd/Ctrl-klik het profiel in een nieuw tabblad.
- Emoji in de tekst van tijdlijnkaarten worden als afbeelding getoond (core `escapedExcerpt`).
- Titel en tekstveld van de composer (nieuw bericht op de tijdlijn) lopen over de volle breedte; het tekstveld is minimaal 8em hoog.
- De regel met likers en de knoppen "Gefällt mir"/"Reaktion" (`HfSocialActions`) staan op de tijdlijnkaart, in de berichtmodal en op de topic-pagina. Bij een directe link haalt het theme de likers op via core `/post_action_users.json`.
- Inklapbare blokken (`[details="Titel"] … [/details]`) werken (door Timo gecontroleerd met een echt testbericht): de core-plugin Details staat aan. Het theme geeft ze een eigen opmaak (kader, roze pijltje, vette titel) in berichttekst, kaarttekst, reacties en de composer-preview (`timeline.scss`).
- Theme-tests draaien automatisch via GitHub Actions in de deploy-repo, bij elke push naar `main` en handmatig via "Run workflow" (`theme/haekelfans-theme/.github/workflows/discourse-theme.yml`, standaard theme-CI van Discourse, nieuwste Discourse-versie). Laatste run: 28/28 geslaagd.
- Topics die via een directe link in de geneste weergave van Discourse openen, tonen alleen onze kaart; de rest van `.nested-view` is via CSS verborgen.

## Open beslissingen

- Oude berichten die `[details]` al bevatten (van vóór het aanzetten van Details) tonen nog de ruwe tekst tot ze opnieuw worden opgebouwd (rebake). Nog niet nagekeken of zulke berichten bestaan.

## Risico's en aandachtspunten

- Lokaal testen gaat niet op de Mac mini: Docker Desktop is daar verwijderd (de `docker`-link is dood) en er is weinig schijfruimte. Draait Docker op een andere Mac, dan kan het daar. De live site weigert `/theme-qunit` (productie-installatie).
- In de testomgeving laadt Discourse alleen het kleurenschema van het theme, niet de eigen CSS. Zichtbaarheid (`isVisible`/`isNotVisible`) die van theme-CSS afhangt valt dus niet te testen; test in plaats daarvan de DOM-structuur of classes.
- CI draait de tests als Engelse gebruiker. Verwachte teksten in tests uit het vertaalbestand halen (`i18n(themePrefix(...))`), niet vast in het Duits.
- De verberg-regel in `topic.scss` hangt af van de DOM-structuur van Discourse' geneste weergave: onze Glimmer-connector staat als `div.hf-topic-view` direct onder `.nested-view`, zonder wrapper. De test "gedeeld concept, geneste weergave" controleert die structuur nu bij elke CI-run.
- Discourse core geeft `input[type="text"]` en `textarea` een vaste breedte (specificiteit 0,1,1). Eigen regels voor invoervelden hebben daarom minstens twee classes nodig (zie `.hf-composer__form .hf-composer__title` in `timeline.scss`).
- `extractError` van Discourse zet „An error occurred:" (Duits: „Ein Fehler ist aufgetreten:") voor de servermelding; daarom gebruikt het theme `hfErrorMessage`.
- De voorbeeldweergave in de browser (`cook` in `discourse/lib/text`) zet emoji-tekens niet om naar afbeeldingen; alleen de server doet dat bij het opslaan. In de composer-preview kan een teken er dus anders uitzien dan in het geplaatste bericht.
- De gebruikerskaart staat in een float-kit-menu (`.fk-d-menu[data-identifier="usercard"]`, z-index 701 op desktop). `timeline.scss` hoogt dat op naar 9150 zolang de berichtmodal open is (alleen `desktop-view`). Na een Discourse-upgrade even controleren of de kaart in de modal nog bovenop staat.

## Log

<!-- Nieuwste bovenaan, één regel per sessie. -->
- 2026-12-11: v1.7.8 (PR #36): tabblad Interface weer zichtbaar voor beheerders (taal per gebruiker), verborgen voor leden. v1.7.9 (PR #38): Security ook alleen voor beheerders. Beide live; CI 28/28. In Chrome gecontroleerd: beheerder ziet beide tabbladen, zonder `hf-admin` alleen Account/Profile/Emails/Notifications. "HF aanpassingen" nagelopen en door Timo uitgezet; site live nagekeken, geen verschil.
- 2026-12-03: v1.7.5 (PR #32): emoji-knop in het reactieveld. "Hi" plaatsen mislukte met een algemene melding (te kort, minimum 3 tekens); v1.7.6 (PR #33) gaf een duidelijke melding onder het veld en zette de cursor terug na het kiezen. De CI-run van v1.7.6 faalde op het voorvoegsel van `extractError`; v1.7.7 (PR #34) toont de servermelding zelf en voegt het emoji-teken in i.p.v. `:code:`. Alle drie live; CI 26/26. Gecontroleerd in Chrome op desktop (kiezer, teken, cursor, melding). Smal venster lukte weer niet; Timo test op een telefoon.
- 2026-11-27: Timo controleerde [details] met een echt bericht: werkt. Theme-tests draaien nu via GitHub Actions (PR #29). De eerste run gaf 19/22. De drie fouten zaten in de tests (Engelse taal in CI, /latest-redirect, theme-CSS niet geladen in tests); gerepareerd in PR #30, nu 22/22.
- 2026-11-26: v1.7.4 (PR #27): Timo zette de core-plugin Details aan; het inklapbare blok kreeg Häkelfans-opmaak. Live; gecontroleerd in Chrome (desktop, ingevoegd blok in berichttekst en reactie, open en dicht). Nog niet gezien: een echt bericht met [details] op de tijdlijnkaart.
- 2026-11-26: v1.7.3 (PR #25): de like-regel en de knoppen ontbraken bij een directe link (en in de modal); nu een gedeeld component. Live; gecontroleerd in Chrome (desktop: deeplink, modal, Reaktion-focus). Het smalle venster lukte niet (de breedte veranderde niet). [details] werkte niet omdat de core-plugin Details uitstaat; Timo zet die zelf aan.
- 2026-11-25: v1.7.2 (PR #23): titel en tekstveld van de composer waren een smal blokje links (vaste breedte uit Discourse core); nu volle breedte. Live; gecontroleerd in Chrome (desktop en smal venster) en op een telefoon. Alleen CSS, geen acceptance-test.
- 2026-11-23: v1.7.0 (PR #20): avatar en naam openen de gebruikerskaart. In de berichtmodal viel de kaart erachter; opgelost in v1.7.1 (PR #21). Beide live; gecontroleerd in Chrome (desktop en smal venster) en op een telefoon, geen problemen.
- 2026-11-19: v1.6.4 (PR #18): emoji-shortcodes in kaarttekst als afbeelding + bericht niet meer dubbel bij directe link (geneste weergave). Regressie (eigen kaart ook verborgen) opgelost in v1.6.5 (PR #19). Beide live en in de browser gecontroleerd.
- 2026-11-18: STATUS.md aangemaakt (status automatisch: laatste activiteit 1 dagen geleden)
