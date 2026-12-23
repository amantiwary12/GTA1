// just the adventure (every clue, the bunker, the Guardian, the diamond):   node quest-only.mjs [page.html, default factory3d.html]
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = "HUNT, Q, BEAST, BUNK, LAB, LAIR, SPECS, questPlace, questMet, questRide, questAnswer, questInteraction, questBodies, questReset, questOut, questFree, questLoad, beastHome, GEMS, gemWorth, updateQuest, setDayHour: h => (dayHour = h),";
const code = t.slice(0, a) + "\nawait (await import(\"./quest-check.mjs\")).questCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL("./quest-run.generated.mjs", import.meta.url), code.split("cockpit.generated.mjs").join("quest-page.generated.mjs").replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import("./quest-run.generated.mjs");
