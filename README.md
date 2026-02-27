# ZZP Boekhouding

Eenvoudige boekhoudsoftware voor ZZP'ers, gebouwd met Next.js.

## Functies

- **Dashboard** - Overzicht van omzet, uitgaven, winst en BTW
- **Inkomsten/Facturen** - Beheer je facturen met automatische nummering
- **Uitgaven** - Registreer zakelijke uitgaven per categorie
- **BTW Overzicht** - Kwartaaloverzicht voor BTW-aangifte

## Installatie

1. **Installeer Node.js** (versie 18 of hoger)
   - Download van https://nodejs.org/

2. **Installeer dependencies**
   ```bash
   cd zzp-boekhouding
   npm install
   ```

3. **Start de development server**
   ```bash
   npm run dev
   ```

4. **Open de app**
   - Ga naar http://localhost:3000

## Data opslag

Alle gegevens worden lokaal opgeslagen in je browser (localStorage). 
Er is geen database of server nodig.

**Let op:** Als je je browsergegevens wist, ben je ook je boekhouddata kwijt.

## BTW tarieven

- 0% - Vrijgesteld
- 9% - Laag tarief (eten, medicijnen, etc.)
- 21% - Standaard tarief

## Categorieën uitgaven

- Kantoorkosten
- Reiskosten
- Software & abonnementen
- Hardware & apparatuur
- Telefoon & internet
- Verzekeringen
- Overig
