# ZZP Boekhouding - Backup & Onderhoud

## Wat waar staat

| Onderdeel | Locatie | Automatisch behouden? |
|-----------|---------|----------------------|
| Code | `/Users/remco/CascadeProjects/zzp-boekhouding` | Nee - maak backup! |
| Data | Supabase (cloud) | Ja |
| Website | Netlify (cloud) | Ja |

## Belangrijke URLs

- **App:** https://boekhouding.netlify.app
- **Supabase Dashboard:** https://supabase.com/dashboard
- **Netlify Dashboard:** https://app.netlify.com/teams/remvandermeer/projects

## Code backup maken

### Optie 1: Simpele kopie
1. Open Finder
2. Ga naar `/Users/remco/CascadeProjects/`
3. Kopieer de map `zzp-boekhouding` naar:
   - Externe harde schijf
   - iCloud Drive
   - Dropbox
   - Google Drive

### Optie 2: GitHub (aanbevolen)
1. Maak account op https://github.com
2. Maak nieuwe repository `zzp-boekhouding`
3. Volg de instructies om code te uploaden

## Na wijzigingen opnieuw deployen

Open Terminal en run:
```bash
cd /Users/remco/CascadeProjects/zzp-boekhouding
npm run build
npx netlify deploy --prod --dir=.next
```

## Supabase data exporteren

1. Ga naar https://supabase.com/dashboard
2. Selecteer je project
3. Ga naar Database > Backups
4. Klik op "Download backup"

## Kosten

| Service | Kosten | Limiet |
|---------|--------|--------|
| Supabase | Gratis | 500MB data, 2GB bestanden |
| Netlify | Gratis | 100GB bandbreedte/maand |

Dit is ruim voldoende voor persoonlijk gebruik.

## Inloggegevens (vul zelf in)

- **App login email:** _______________
- **App login wachtwoord:** _______________
- **Supabase email:** _______________
- **Netlify email:** _______________

---

Laatst bijgewerkt: Januari 2026
