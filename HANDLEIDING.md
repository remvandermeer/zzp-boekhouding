# ZZP Boekhouding - Handleiding

Een complete handleiding voor het gebruik van de ZZP Boekhouding applicatie.

---

## Inhoudsopgave

1. [Aan de slag](#aan-de-slag)
2. [Dashboard](#dashboard)
3. [Klanten beheren](#klanten-beheren)
4. [Projecten](#projecten)
5. [Offertes](#offertes)
6. [Facturen](#facturen)
7. [Terugkerende facturen](#terugkerende-facturen)
8. [Uitgaven](#uitgaven)
9. [Urenregistratie](#urenregistratie)
10. [Kilometers](#kilometers)
11. [BTW Overzicht](#btw-overzicht)
12. [Belasting](#belasting)
13. [Rapportages](#rapportages)
14. [Bankimport](#bankimport)
15. [Instellingen](#instellingen)
16. [Export & Backup](#export--backup)

---

## Aan de slag

### Wat heb je nodig?
- Een moderne webbrowser (Chrome, Firefox, Safari, Edge)
- Internetverbinding

### Eerste keer opstarten
1. Open de applicatie in je browser
2. Ga naar **Instellingen** om je bedrijfsgegevens in te vullen
3. Voeg je eerste klant toe via **Klanten**
4. Je bent klaar om te beginnen!

---

## Dashboard

Het dashboard geeft een overzicht van je belangrijkste financiële gegevens.

### Wat zie je op het dashboard?
- **Omzet dit jaar** - Totaal gefactureerd bedrag
- **Openstaande facturen** - Nog te ontvangen betalingen
- **Uitgaven dit jaar** - Totale kosten
- **BTW te betalen** - Geschatte BTW afdracht

### Navigatie
Gebruik het menu aan de linkerkant om naar verschillende onderdelen te navigeren.

---

## Klanten beheren

### Nieuwe klant toevoegen
1. Ga naar **Klanten** in het menu
2. Klik op **Nieuwe klant** (rechtsbovenhoek)
3. Vul de gegevens in:
   - **Bedrijfsnaam/Naam** (verplicht)
   - E-mailadres
   - Telefoonnummer
   - Adres, Postcode, Plaats
   - KVK-nummer
   - BTW-nummer
4. Klik op **Toevoegen**

### Klant bewerken
1. Klik op een klantkaart om deze te openen
2. Pas de gegevens aan
3. Klik op **Opslaan**

### Klant verwijderen
1. Klik op het rode prullenbak-icoon op de klantkaart
2. Bevestig de verwijdering

---

## Projecten

Projecten helpen je om werk per klant te organiseren en uren bij te houden.

### Nieuw project aanmaken
1. Ga naar **Projecten**
2. Klik op **Nieuw project**
3. Vul in:
   - **Projectnaam** (verplicht)
   - **Klant** (selecteer uit lijst)
   - Omschrijving
   - Status (Actief, On hold, Afgerond)
   - Budget (optioneel)
   - Start- en einddatum
4. Klik op **Toevoegen**

### Project statistieken
Bij elk project zie je:
- Totaal gewerkte uren
- Gegenereerde omzet
- Budgetvoortgang (indien ingesteld)

---

## Offertes

### Nieuwe offerte maken
1. Ga naar **Offertes**
2. Klik op **Nieuwe offerte**
3. Selecteer een **klant**
4. Vul het **onderwerp** in
5. Voeg regels toe:
   - Omschrijving van de werkzaamheden
   - Aantal
   - Prijs per stuk
   - BTW-percentage (0%, 9%, 21%)
6. Stel de **geldigheidsduur** in (standaard 30 dagen)
7. Klik op **Toevoegen**

### Offerte status
- **Concept** - Nog niet verstuurd
- **Verstuurd** - Wacht op reactie klant
- **Geaccepteerd** - Klant akkoord
- **Afgewezen** - Klant niet akkoord

### Offerte omzetten naar factuur
1. Open een geaccepteerde offerte
2. Klik op **Omzetten naar factuur**
3. Er wordt automatisch een factuur aangemaakt

---

## Facturen

### Nieuwe factuur maken
1. Ga naar **Facturen** (in menu: Inkomsten)
2. Klik op **Nieuwe factuur**
3. Selecteer een **klant**
4. Vul het **onderwerp** in
5. Voeg werkzaamheden toe:
   - Omschrijving
   - Aantal
   - Prijs
   - BTW-percentage
6. Controleer de totalen onderaan
7. Klik op **Toevoegen**

### Factuurnummer
Factuurnummers worden automatisch gegenereerd in het formaat:
`XX-JJ KKK` (volgnummer-jaar klantcode)

### Factuur als betaald markeren
1. Klik op de **Open/Betaald** knop in de statuskolom
2. De status wisselt tussen Open en Betaald

### Factuur downloaden als PDF
1. Klik op het **download-icoon** bij de factuur
2. De PDF wordt gegenereerd en gedownload

### Factuur per e-mail versturen
1. Klik op het **mail-icoon** bij de factuur
2. Je e-mailprogramma opent met een vooringevulde mail

---

## Terugkerende facturen

Voor klanten die je maandelijks of periodiek factureert.

### Terugkerende factuur instellen
1. Ga naar **Terugkerend**
2. Klik op **Nieuwe terugkerende factuur**
3. Selecteer klant en vul werkzaamheden in
4. Kies de **frequentie**:
   - Wekelijks
   - Maandelijks
   - Per kwartaal
   - Jaarlijks
5. Stel de **volgende factuurdatum** in
6. Klik op **Toevoegen**

### Factuur genereren
1. Klik op **Genereer factuur** bij een terugkerende factuur
2. Er wordt een nieuwe factuur aangemaakt
3. De volgende factuurdatum wordt automatisch bijgewerkt

### Pauzeren/Hervatten
Klik op het pauze/play icoon om een terugkerende factuur tijdelijk te stoppen of te hervatten.

---

## Uitgaven

### Nieuwe uitgave toevoegen
1. Ga naar **Uitgaven**
2. Klik op **Nieuwe uitgave**
3. Vul in:
   - **Omschrijving** (verplicht)
   - **Categorie** (selecteer uit lijst)
   - **Bedrag** (exclusief BTW)
   - **BTW-percentage**
   - **Datum**
4. Klik op **Toevoegen**

### Categorieën
- Kantoorkosten
- Reiskosten
- Software & abonnementen
- Hardware & apparatuur
- Telefoon & internet
- Verzekeringen
- Overig

### Bon uploaden (toekomstige functie)
In een volgende versie kun je bonnen uploaden en koppelen aan uitgaven.

---

## Urenregistratie

### Uren registreren
1. Ga naar **Urenregistratie**
2. Klik op **Nieuwe registratie**
3. Vul in:
   - **Klant**
   - **Project** (optioneel)
   - **Omschrijving** van werkzaamheden
   - **Datum**
   - **Aantal uren**
   - **Uurtarief**
4. Klik op **Toevoegen**

### Uren factureren
1. Selecteer niet-gefactureerde uren
2. Klik op **Factureren**
3. De uren worden omgezet naar een factuur

### Filters
- Filter op jaar
- Bekijk alleen niet-gefactureerde uren

---

## Kilometers

Voor zakelijke ritten die je wilt declareren.

### Rit toevoegen
1. Ga naar **Kilometers**
2. Klik op **Nieuwe rit**
3. Vul in:
   - **Datum**
   - **Klant** (optioneel)
   - **Bestemming**
   - **Doel van de rit**
   - **Kilometers**
   - **Tarief per km** (standaard €0,23)
4. Klik op **Toevoegen**

### Kilometervergoeding
Het standaard tarief van €0,23 per kilometer is de belastingvrije vergoeding. Je kunt dit aanpassen indien nodig.

---

## BTW Overzicht

### Kwartaaloverzicht
Het BTW overzicht toont per kwartaal:
- **BTW ontvangen** - BTW op je facturen
- **BTW betaald** - BTW op je uitgaven
- **Te betalen** - Het verschil (af te dragen aan Belastingdienst)

### Jaar selecteren
Gebruik de dropdown rechtsboven om een ander jaar te bekijken.

### BTW aangifte deadlines
- **Q1**: uiterlijk 30 april
- **Q2**: uiterlijk 31 juli
- **Q3**: uiterlijk 31 oktober
- **Q4**: uiterlijk 31 januari (volgend jaar)

---

## Belasting

### Belastingaanslagen registreren
1. Ga naar **Belasting**
2. Klik op **Nieuwe aanslag**
3. Vul in:
   - **Jaar**
   - **Type** (Voorlopig/Definitief)
   - **Aanslagbedrag**
   - Uitsplitsing (IB, premies, heffingskorting)
   - **Vervaldatum**
4. Klik op **Toevoegen**

### Betalingen bijhouden
- Registreer deelbetalingen
- Zie openstaand bedrag per aanslag

---

## Rapportages

### Winst & Verlies overzicht
Toont voor het geselecteerde jaar:
- Totale omzet (excl. BTW)
- Totale kosten (excl. BTW)
- Bruto winst
- BTW af te dragen

### Kosten per categorie
Grafisch overzicht van je uitgaven per categorie.

### Urenstatistieken
- Totaal gewerkte uren
- Waarde van uren
- Nog te factureren uren
- Gemiddeld uurtarief

### Exporteren
Klik op **Export CSV** om de gegevens te downloaden voor je boekhouder of belastingaangifte.

---

## Bankimport

### CSV uploaden
1. Ga naar **Bankimport**
2. Download een CSV export van je bank (ING, Rabobank, ABN AMRO)
3. Klik op **Upload CSV**
4. Selecteer het bestand

### Automatisch matchen
De app probeert transacties automatisch te koppelen aan:
- Openstaande facturen (inkomsten)
- Geregistreerde uitgaven

### Uitgave aanmaken vanuit transactie
1. Bij niet-gematchte uitgaven, klik op **Toevoegen als uitgave**
2. Selecteer een categorie
3. De uitgave wordt automatisch aangemaakt

---

## Instellingen

### Bedrijfsgegevens
Vul hier je bedrijfsgegevens in die op facturen komen:
- Bedrijfsnaam
- Adres, Postcode, Plaats
- Telefoon, E-mail
- KVK-nummer
- BTW-nummer
- IBAN
- Website
- Tagline

### Betaaltermijn
Stel de standaard betaaltermijn in (bijv. 14 of 30 dagen).

### Algemene voorwaarden
Voeg je algemene voorwaarden toe die onderaan facturen worden getoond.

---

## Export & Backup

### Gegevens exporteren
1. Ga naar **Export & Backup**
2. Selecteer wat je wilt exporteren:
   - Facturen
   - Uitgaven
   - Klanten
   - Alle gegevens
3. Kies het formaat (CSV/JSON)
4. Klik op **Exporteren**

### Backup maken
Maak regelmatig een backup van al je gegevens voor de zekerheid.

---

## Tips voor ZZP'ers

### Administratie bijhouden
- Registreer uitgaven direct na aankoop
- Factureer tijdig na afronding werk
- Controleer maandelijks openstaande facturen

### BTW aangifte
- Houd je BTW overzicht bij
- Bewaar alle bonnen (digitaal of fysiek)
- Doe aangifte voor de deadline

### Belastingaangifte
- Exporteer je jaaroverzicht voor de aangifte
- Bewaar administratie minimaal 7 jaar

---

## Veelgestelde vragen

### Kan ik de app offline gebruiken?
Nee, de app heeft een internetverbinding nodig om gegevens op te slaan.

### Zijn mijn gegevens veilig?
Ja, gegevens worden opgeslagen in een beveiligde database (Supabase).

### Kan ik meerdere gebruikers toevoegen?
Momenteel is de app ontworpen voor één gebruiker. Multi-user ondersteuning kan in de toekomst worden toegevoegd.

### Hoe maak ik een backup?
Ga naar Export & Backup en exporteer al je gegevens als JSON bestand.

---

## Support

Heb je vragen of problemen? Neem contact op via:
- E-mail: remmac@me.com
- Website: www.remmac.nl

---

*Laatste update: Januari 2026*
*Versie: 1.0*
