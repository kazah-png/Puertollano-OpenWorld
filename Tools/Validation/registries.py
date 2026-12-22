"""Checks the reference and facade registries and writes their readable pages.

Usage: python Tools/Validation/registries.py
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CLASSES = {"VERIFIED", "REFERENCE_BASED", "PARTIALLY_RECONSTRUCTED", "PROCEDURAL_APPROXIMATION", "FICTIONAL_INTERIOR", "REFERENCE_REQUIRED"}
FIELDS = ("id", "name", "at", "class", "sources", "look", "status", "gaps", "photo", "licence")


def load(name):
    return json.loads((ROOT / "Data/References" / name).read_text(encoding="utf-8"))


def main():
    bad, ref, fac = [], load("reference_registry.json")["places"], load("facade_registry.json")["premises"]
    over = json.loads((ROOT / "Data/Overrides/overrides.json").read_text(encoding="utf-8"))
    recipes = set(re.findall(r"style: '(\w+)'", (ROOT / "Prototype/src/facades.js").read_text(encoding="utf-8")))
    for kind, rows in (("place", ref), ("facade", fac)):
        ids = [r["id"] for r in rows]
        bad += [f"{kind}: repeated id {i}" for i in set(ids) if ids.count(i) > 1]
    for r in ref:
        bad += [f"{r['id']}: missing {k}" for k in FIELDS if k not in r]
        if r["class"] not in CLASSES: bad.append(f"{r['id']}: unknown class {r['class']}")
        if not r["sources"] or any(not re.fullmatch(r"\d{4}-\d\d-\d\d", s["seen"]) for s in r["sources"]): bad.append(f"{r['id']}: source without date")
        if r["class"] in ("REFERENCE_REQUIRED", "PARTIALLY_RECONSTRUCTED") and not r["gaps"] and not r["photo"]: bad.append(f"{r['id']}: says nothing about what is missing")
    for r in fac:
        if r["recipe"] not in recipes: bad.append(f"{r['id']}: no recipe {r['recipe']}")
        if r["position"] not in CLASSES or r["front"] not in CLASSES: bad.append(f"{r['id']}: unknown class")
    official = {s["id"] for s in over["shops"] if s["kind"] == "tobacco"}
    bad += [f"{i}: tobacconist without a registry entry" for i in official - {r["id"] for r in fac}]
    out = ["# Reference registry", "", "Written by `Tools/Validation/registries.py` from `Data/References/reference_registry.json`. Do not edit by hand.", "", "Sources were only looked at. No picture, texture or model was copied. Coordinates are game metres.", "", "| Place | At | Class | Based on | State | What is still wrong or unknown | Photograph that would help |", "|---|---|---|---|---|---|---|"]
    out += [f"| {r['name']} | {r['at'][0]:.0f}, {r['at'][1]:.0f} | `{r['class']}` | {'; '.join(s['what'] for s in r['sources'])} | {r['status']} | {r['gaps'] or 'None noted'} | {r['photo'] or ''} |" for r in ref]
    (ROOT / "Documentation/WorldDesign/REFERENCE_REGISTRY.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    out = ["# Shop fronts", "", "Written by `Tools/Validation/registries.py` from `Data/References/facade_registry.json`; the first part is kept in this script.", "", "## How a front is made", "", "1. Identify the business and its public name.", "2. Check its position in two sources, or in one official list.", "3. Tie it to a building of the map: `frontage()` takes the nearest free street wall.", "4. Look at public pictures and note the date. Nothing is downloaded into the repository.", "5. Note proportions, entrance, windows, materials, colours, awning, terrace.", "6. Write a recipe in `Prototype/src/facades.js` with own geometry and vertex colours.", "7. Put the name in plain letters. No logo.", "8. Check that the door opens and that nothing blocks it (`Tests/world.mjs`, `Tests/landmarks.mjs`).", "9. Compare again with the reference and write what is still missing.", "10. Keep position corrections in `Data/Overrides/overrides.json`. Recipes and overrides are applied on load, so a rebuild of the world does not remove them.", "", "No front below has been compared with a photograph yet. The recipes give each trade a recognisable look; they are not surveys.", "", "| Premises | At | Position | Front | Recipe | Known | Missing |", "|---|---|---|---|---|---|---|"]
    out += [f"| {r['name']} | {r['at'][0]:.0f}, {r['at'][1]:.0f} | `{r['position']}` | `{r['front']}` | {r['recipe']} | {r['known']} | {r['missing']} |" for r in fac]
    (ROOT / "Documentation/WorldDesign/FACADE_REGISTRY.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{len(ref)} places, {len(fac)} fronts, {len(bad)} problems"); [print("  " + b) for b in bad]
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
