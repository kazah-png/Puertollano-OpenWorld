# Shop fronts

Written by `Tools/Validation/registries.py` from `Data/References/facade_registry.json`; the first part is kept in this script.

## How a front is made

1. Identify the business and its public name.
2. Check its position in two sources, or in one official list.
3. Tie it to a building of the map: `frontage()` takes the nearest free street wall.
4. Look at public pictures and note the date. Nothing is downloaded into the repository.
5. Note proportions, entrance, windows, materials, colours, awning, terrace.
6. Write a recipe in `Prototype/src/facades.js` with own geometry and vertex colours.
7. Put the name in plain letters. No logo.
8. Check that the door opens and that nothing blocks it (`Tests/world.mjs`, `Tests/landmarks.mjs`).
9. Compare again with the reference and write what is still missing.
10. Keep position corrections in `Data/Overrides/overrides.json`. Recipes and overrides are applied on load, so a rebuild of the world does not remove them.

No front below has been compared with a photograph yet. The recipes give each trade a recognisable look; they are not surveys.

| Premises | At | Position | Front | Recipe | Known | Missing |
|---|---|---|---|---|---|---|
| Mesón La Venta | -154, -306 | `REFERENCE_BASED` | `PARTIALLY_RECONSTRUCTED` | meson | Position and name: Overture Maps. Tavern of traditional food | Real materials, door, windows and sign |
| Mercadona, Paseo | -156, -320 | `REFERENCE_BASED` | `PARTIALLY_RECONSTRUCTED` | market | Position and name: OpenStreetMap and Overture Maps | Width of the front, number of doors, sign |
| Mercadona, Avenida Primero de Mayo | 346, 138 | `REFERENCE_BASED` | `PARTIALLY_RECONSTRUCTED` | market | Position and name: OpenStreetMap and Overture Maps | Real front |
| Mercadona, Calle Asdrúbal | -97, 615 | `REFERENCE_BASED` | `PARTIALLY_RECONSTRUCTED` | market | Position and name: open data and a public directory | Real front |
| Mercadona, north | 564, -1725 | `REFERENCE_BASED` | `PARTIALLY_RECONSTRUCTED` | market | Position and name: OpenStreetMap | Real front |
| Estanco, Calle Aduana, 7 | -237, 86 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130155; CartoCiudad position | Real front |
| Estanco, Paseo San Gregorio, 67 | -159, -349 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130156; CartoCiudad position | Real front |
| Estanco, Avenida Primero de Mayo, 41 | 325, 132 | `REFERENCE_BASED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130157; CartoCiudad position | Real front |
| Estanco, Calle Calveros, 29 | -396, 390 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130159; CartoCiudad position | Real front |
| Estanco, Calle Olivo, 36 | -88, 425 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130160; CartoCiudad position | Real front |
| Estanco, Paseo San Gregorio, 13 | -53, -7 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130161; CartoCiudad position | Real front |
| Estanco, Paseo San Gregorio, 91 | -186, -547 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130162; CartoCiudad position | Real front |
| Estanco, Avenida Primero de Mayo, 96 | 676, 217 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130163; CartoCiudad position | Real front |
| Estanco, Avenida Ciudad Real, 11 | 32, -1141 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130165; CartoCiudad position | Real front |
| Estanco, Calle Juan Bravo, 11 | 19, 214 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130166; CartoCiudad position | Real front |
| Estanco, Carretera de Almodóvar, 17 | -260, -1046 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130167; CartoCiudad position | Real front |
| Estanco, Calle Menéndez Pelayo, 16 | 320, 25 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130168; CartoCiudad position | Real front |
| Estanco, Calle Cruces, 30 | -353, -189 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130169; CartoCiudad position | Real front |
| Estanco, Calle Gran Capitán, 18 | 137, 376 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130170; CartoCiudad position | Real front |
| Estanco, Calle Asdrúbal, 40 | -150, 817 | `REFERENCE_BASED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130171; CartoCiudad position | Real front |
| Estanco, Paseo San Gregorio, 28 | -14, -153 | `REFERENCE_BASED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130172; CartoCiudad position | Real front |
| Estanco, Calle Vélez, 4 | -138, -98 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130173; CartoCiudad position | Real front |
| Estanco, Calle Enrique Ferrándiz, 16 | 2432, -4368 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130065; CartoCiudad position | Real front |
| Estanco, Calle José María Roales, 1 | 2560, -4390 | `VERIFIED` | `PROCEDURAL_APPROXIMATION` | tobacco | Official list of the Comisionado para el Mercado de Tabacos, code 130066; CartoCiudad position | Real front |
