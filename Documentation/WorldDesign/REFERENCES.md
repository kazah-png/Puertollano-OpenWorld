# References for handmade places

Photographs were used to look at shapes and colours. None is copied into the game, and no Google or Street View image was used.

| Source | Used for |
|---|---|
| Wikimedia Commons, by 19Tarrestnom65 (CC BY-SA 4.0), Zarateman (CC0), Feranza (CC BY-SA 3.0) and Javier martin (public domain) | Hospital, Paseo with its fountains, bandstand and floral clock, churches of Gracia and Santa Bárbara, stadium, sports hall |
| Spanish Wikipedia, article on the stadium | Pitch size, seats, year |
| PNOA orthophoto, CC BY 4.0 scne.es | New hospital, fairground, tree crowns, outlines without other source |
| OpenStreetMap, ODbL 1.0 | Every outline and position |

## Adding a photograph from the owner

1. The owner takes it from a public place, without faces or number plates in the foreground.
2. It goes to `Data/OwnerPhotos/<place>/` on the owner's computer. The folder is not committed: the pictures stay private unless the owner says otherwise.
3. Note place, date, direction and what it settles in the table above.
4. Correct the model in `Prototype/src/landmarks.js` or the entry in `Data/Overrides/overrides.json`, and raise its class.
5. Run `Tests/placement.mjs` and compare a capture from the same spot.
