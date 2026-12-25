# 3D-Bewegungen schreiben

Jede Bibliotheksübung bekommt eine Bewegung für die 3D-Punktfigur. Eine Datei unter `tools/figures/moves/` deckt mehrere Familien ab. `build.mjs` löst die Haltungen, prüft sie und schreibt `assets/figures/moves.json`. Zur Laufzeit rechnet nur `src/engine/pose.js`.

```js
import { barbell, bench, dumbbells, pose, rep, stand, supine } from '../lib.mjs';
export default {
  'bench-press': (eq, e) => ({ keys: [haltung0, aenderung1], time: rep(1.3, .15, .9, .3), cam: [122, 22], props: [bench(), eq === 'bb' ? barbell() : dumbbells()] }),
};
```
Fertige Beispiele (Kniebeuge, Bankdrücken, Klimmzug, Liegestütz, Curl) stehen in `tools/figures/beispiele.mjs`.

Schlüssel ist die **Zeile** (`row`) der Bibliothek, `eq` das Gerätekürzel (bb Langhantel, db zwei Kurzhanteln, d1 eine Kurzhantel, kb eine Kettlebell, k2 zwei, bw Körpergewicht, ez, tb Trap Bar, lm Landmine, sm Multipresse, ca Kabel, ma Maschine, ba Band, pl Scheibe, mb Medizinball, tr Schlingentrainer, ri Ringe, gb Gymnastikball, sl Gleitscheiben), `e` der Eintrag (`id`, `name`, `en`, `needs`, `primary` …). Jedes Gerät, das die Zeile nennt, muss richtig aussehen. Teile Grundhaltungen über Hilfsfunktionen in deiner Datei.

## Achsen und Einheiten
Meter und Grad. y oben, Boden y = 0. Die stehende Figur schaut nach +z, ihre linke Seite ist +x. Grösse 1.73 m. In Ruhe: Hüftmitte y .93, Schultergelenk y 1.38 x ±.20, Hüftgelenk x ±.10, Oberarm .27, Unterarm .24, Oberschenkel .34, Unterschenkel .44, Brustbein z +.11, Rücken z −.11, Fusslänge: Ferse z −.055, Ballen +.125, Zehenspitze +.19 vom Knöchel.

## Bewegung (`spec`)
- `keys`: erste Haltung vollständig, weitere nur als Änderung **gegenüber der ersten**. Eine einzige Haltung ergibt eine Halteübung oder Dehnung ohne Bewegung.
- `time`: je Haltung `[halten, Bewegung zur nächsten]` in Sekunden; nach der letzten geht es zurück zur ersten. `rep(ab, halten, auf, ruhe)` für zwei Haltungen. So kurz wie nötig: normale Wiederholung 2.2–3 s, abwechselnde Seiten doppelt, Explosives schneller. Ablassen etwas langsamer als Heben.
- `via: [0, 1, 0]`: markierte Haltungen werden ohne Halt durchlaufen (Schwung, Reissen, Burpee, Kreisbewegungen; bei Kreisen alle auf 1).
- `cam: [yaw, el]`: Startansicht. yaw 0 von vorne, 90 von links, 180 von hinten; meist 30–60, liegend 110–130, Rückenübungen 140–160. Der arbeitende Muskel und der Gelenkwinkel sollen sichtbar sein. Der Ausschnitt ergibt sich von selbst.
- `still`: Nummer der Haltung für das Vorschaubild, Vorgabe 1.
- `air: true` Sprung oder Hang, `anchored: true` von Kabel/Band/Partner gehalten (keine Balanceprüfung), `ok: ['balance']` duldet einzelne Meldungen, nur mit Begründung als Kommentar.
- `muscles: { biceps: 1, forearms: .45 }` nur, wenn die Bibliothek nichts Brauchbares liefert.
- `side: 'L'|'R'`: färbt nur die Muskeln dieser Seite. Bei einseitigen Übungen erkennt der Bau die Seite an der Bewegung, bei Dehnungen steht sie in der Tabelle `SIDE` in lib.mjs.

## Bewegungsqualität
Das rechnet `pose.js` von selbst: Halte bis .32 s gelten als Umkehrpunkt, dort wechselt die Richtung federnd statt mit Stillstand. Längere Halte stehen wirklich still. `via`-Haltungen werden mit stetiger Geschwindigkeit und Beschleunigung durchlaufen. Kopf, Wirbelsäule und Handgelenke folgen dem Antrieb etwas später, dazu kommt die Atmung. Hängende Kettlebells (`'hang'`, Bezüge `Lp`, `Rp`, `mp`, `bp`) sind gedämpfte Pendel und folgen der Handbewegung mit leichtem Nachlauf. Beim Kettlebell Swing liegt die Kugel stattdessen in der Armlinie, der Nachlauf steht als Handgelenkswinkel in `PHASEN`. Weite Schwenks eines Arms oder Beins (ab etwa 40°) laufen auf dem Kreisbogen.

Das muss die Übungsdatei leisten:
- **Antrieb zuerst.** Bei Schwung und Explosivem strecken Hüfte und Beine früher als Schultern und Arme (Reihenfolge Hüfte, Knie, Schulter, Ellbogen). Dazu Zwischenhaltungen mit `via: 1`, in denen die Gelenke verschieden weit sind. Hin- und Rückweg sind selten gleich. Vorbild: `PHASEN` in `huefte.mjs` (Kettlebell Swing).
- **Tempo ungleich.** Kontrolliert ablassen, zügig heben. Eine Umkehr unten braucht keinen langen Halt. Pausen nur, wo die Übung sie verlangt oder die Arbeitsposition gezeigt wird (dann ab .35 s).
- **Bahn der Last.** Stangen laufen nahe am Körper und über dem Mittelfuss, beim Bankdrücken in einem leichten Bogen von der unteren Brust über die Schultern. Wo eine gerade Linie falsch wäre, eine Zwischenhaltung setzen.
- **Sprünge und Flug.** `fly: [[2, 5]]`: Zwischen dem Beginn dieser Haltungen bewegt sich das Becken im freien Fall, die Höhe der Haltungen dazwischen kommt aus der Flugzeit (0.4 s ergeben 20 cm, 0.5 s 31 cm). Vorher ausholen mit Gegenbewegung und Armschwung, Fussspitze zuletzt vom Boden, Landung auf dem Ballen und mit gebeugten Knien auffangen, tiefster Punkt erst danach. Bei Füssen mit `at` die Höhe passend mitführen.
- **Gewicht spürbar.** Der Körper gleicht die Last aus: Schwerpunkt über dem Fuss, vor dem Umsetzen kurz tiefer gehen, beim Auffangen nachgeben.
- **Gelenke.** Beim Heben über Kopf `shrug` 12–20, beim Ziehen das Schulterblatt zuerst (`pro` von + nach −), Knie in Richtung der Zehen, Wirbelsäule nur rund, wo es die Übung verlangt.
- **Armschwung beim Sprung.** Die Haltungen um den Absprung liegen nur Hundertstel auseinander. Der Arm braucht einen eigenen Verlauf über die ganze Flugzeit (`mitArmen` in `kniebeugen.mjs`), sonst schnellt er.
- **Lange Arme an fester Last.** Ziele knapp unter der vollen Streckung wählen (Ellbogen 150–166°), sonst löst sich die Hand unterwegs. Der Bau prüft das mit 25 Bildern pro Sekunde.
- `hand.flat`, `palm` und `ax` sind immer Weltrichtungen. Für Front-Racks sind Armwinkel (`up`, `bend`) zuverlässiger als `at`.
- `node tools/figures/blatt.mjs <Ziel.png> <…> --film 10` zeigt die Bewegung als Bildfolge, `--an elbow.L --r .3` ein Gelenk aus der Nähe, `--view 90,6` die ganze Folge von der Seite.

## Haltung
`pose(a, b, …)` mischt Angaben, die spätere gewinnt.
- `pos` [x, y, z] Hüftmitte, `lean` Neigung des Beckens nach vorne (−90 Rückenlage Kopf bei −z, 90 Bauchlage Kopf bei +z, 180 Kopfstand), `yaw` Drehung nach links, `roll` Kippung (90 = liegt auf der rechten Seite, linke Seite oben).
- `flex` Rumpfbeugung (+ rund, − Hohlkreuz, bis etwa 70/−35), `side` Seitneigung (+ kippt zur rechten Seite), `twist` Drehung der Brust nach links. `nod` Kopf (+ Kinn zur Brust), `tilt`, `turn` (+ nach links).
- `arms` und `legs` gelten für beide Seiten, x zeigt darin **nach aussen** und wird rechts gespiegelt. `armL`, `armR`, `legL`, `legR` überschreiben eine Seite mit **echten** Koordinaten (rechts ist x negativ).

**Arm**, zwei Arten (innerhalb einer Übung nicht wechseln):
- Ziel: `at: [x, y, z]` ist die Griffmitte (bei flacher Hand die Auflagefläche der Handfläche). `el` zeigt, wohin der Ellbogen weist. `in: 'w'` Welt (Vorgabe), `'c'` Brustkorb, `'p'` Becken, `'h'` Kopf; bei c/p/h gelten Koordinaten des **stehenden** Körpers und wandern mit (Beispiel Hand an der Hüfte: `{ in: 'p', at: [.17, .98, .03] }`).
- Winkel: `up: [x, y, z]` Richtung des Oberarms im Brustkorb (unten [0,-1,0], vorne [0,0,1], seitlich [1,0,0], über Kopf [0,1,0]), `bend` Beugung im Ellbogen, `el` wohin der Ellbogen zeigt; der Unterarm beugt sich zur Gegenseite. `in: 'w'` nimmt Weltrichtungen.
- `hand`: Zahl = Unterarmdrehung aus der Hammerstellung, +90 Handfläche nach vorne/oben (Untergriff), −90 Obergriff. `'over'`/`'under'` für eine gerade Stange in beiden Händen (Achse kommt von der Stange). `{ ax: [x,y,z] }` Achse in Daumenrichtung vorgeben. Das Handgelenk knickt seitlich höchstens 20° zum Daumen und 30° zum kleinen Finger ab, darüber fasst die Hand schräg. `{ ax, frei: 1 }` für Kurzhanteln, Kettlebells und Kabelgriffe in einer Hand: Der Griff bleibt in jedem Bild quer zum Unterarm und das Gewicht kippt mit. `{ flat: [Fingerrichtung], palm: [wohin die Handfläche schaut] }` für aufgestützte oder offene Hände.
- `wrist` Streckung, `shrug` Schulter heben (Grad, bis 25), `pro` Schulter nach vorne (bis 25, negativ zurück), `grip`: 'grip', 'flat', 'loose', 'fist'.

**Bein**:
- Ziel: `at: [x, y, z]` Sohle unter dem Knöchel bei flachem Fuss (y = Höhe der Unterlage), `out` Fuss nach aussen, `heel` Ferse angehoben (Drehung um den Ballen, bis 75) oder negativ Zehen angehoben (−90 Sohle an der Wand), `knee` wohin das Knie zeigt (Vorgabe: Fussrichtung).
- Winkel: `thigh: [x,y,z]` im Becken (unten [0,-1,0], vorne [0,0,1]), `bend` Kniebeugung, `knee`, `toes` Streckung im Sprunggelenk, `in: 'w'` für Weltrichtungen. Knien: `thigh: [0,-1,0], in: 'w', bend: 90, toes: 60` mit `want: { 'low:any': 0 }`.

**Bedingungen** statt Raten: `want: { Messwert: Ziel }, free: ['y', 'z', 'lean', 'arms.at.2', …]`. Der Löser passt die freien Werte an. Startwerte müssen ungefähr stimmen, höchstens etwa vier freie Werte.
Messwerte: `elbow`, `knee`, `hip`, `ankle` (Innenwinkel in Grad, einseitig `kneeL`; gestreckt sind Ellbogen und Knie etwa 172, Hüfte 167), `com`/`comx` (Schwerpunkt vor bzw. links der Fussmitte in cm, 0 = Mittelfuss), `low:Teil` (tiefster Hautpunkt in cm; trunk, back, glutes, head, feet, footL, knees, kneeL, shins, thighs, legs, forearms, forearmL, upperarms, hands, any), `x:|y:|z:` + head, chin, neck, chest, shoulder, elbow, grip, wrist, hip, knee, ankle, toe, heel (+L/R) in cm.
want und free werden nicht in weitere Haltungen übernommen. Typisch: Kniebeuge `want: { knee: 68, com: 0 }, free: ['y','z']`; Rückenlage auf 45 cm hoher Bank `want: { 'low:trunk': 44.2 }, free: ['y']`.
Startpunkte: `stand(breite, out)`, `split(länge, 'L'|'R')`, `supine(h)`, `prone(h)`, `sit(h, füsse)`, `onIncline(winkel)`.

## Geräte (`props`, beliebig verschachtelte Listen)
`dumbbells('L','R')`, `oneDumbbell('y'|'x'|'z')` in beiden Händen, `barbell({ f, at, plate, half, plates })` (Vorgabe zwischen den Händen; auf dem Rücken `{ f: 'spine01', at: [0, 1.47, -.075] }`, vorne auf den Schultern etwa `[0, 1.43, .12]`), `ezBar`, `trapBar`, `smith(z)`, `kettlebell(hand, 'hang'|'rack'|'up'|'kipp')` (kipp hängt und legt sich beim Umsetzen oder Reissen auf den Handrücken), `kettlebellTwo('hang'|'goblet')`, `plate`, `medball`, `bench({ h, head, foot })`, `incline(winkel)`, `step(h, z, tiefe, breite)`, `pullupBar`, `dipBars`, `cable([x,y,z], 'L'|'R'|'mid'|'bar')`, `straightHandle`, `rope([x,y,z])`, `band(a, b)`, `straps`, `wall(z)`, `swissBall`, `landmine`, `mat`. Grundformen für alles Weitere, etwa Maschinenpolster: `box(c, halbeKanten, { f, r: [x,y,z] })`, `cyl(a, b, r, { f })`, `ball(c, r, { f })`, `ring(c, achse, r, dicke, { f })`.
Bezugssystem `f`: 'w' Welt, 'bar' (Mitte der Hände, x entlang der Stange), 'mid' (Mitte der Hände, y oben), 'L'/'R' Hand (x Griffachse, y Fingerrichtung, z aus der Handfläche), 'Lg'/'Rg' Hand mit y senkrecht (hängende Lasten), oder ein Knochen wie 'spine01', 'head', 'lowerleg01.L', 'foot.R' (Koordinaten des stehenden Körpers, wandern mit). `on: [i, j]` zeigt ein Gerät nur vom Beginn der Haltung i bis zum Beginn der Haltung j (auch über das Schleifenende, etwa `[3, 1]`), für Handwechsel und Würfe; an fertige Geräte per `.map(s => ({ ...s, on: [0, 2] }))`. `path: [[k, x, y, z], …]` verschiebt eine Form entlang von Punkten (k = Haltung, auch gebrochen, etwa 1.5), für Würfe zusammen mit `on`; bei einer Linie bewegt es das Ende b. `spin: n` dreht sie n-mal je Schleife um ihre x-Achse (Springseil). `o: 1` nimmt ein Gerät aus dem Bildausschnitt aus (Türme, Wände), `q` 0–1 verringert die Punktdichte grosser Flächen. Maschinen schlicht halten: Sitz, Lehne, bewegtes Polster oder Griff, höchstens ein Rahmen. Bewegte Teile an Hand oder Knochen hängen.

## Arbeitsweise
1. Vor dem Schreiben die Anleitung der Übung lesen: `assets/library/details-*.json` (Text je Familie und Zeile) und die Quellzeilen in `tools/library/*.mjs`. Ist die Ausführung nicht ganz klar, im Internet nachschlagen (mehrere Quellen) und Gelenkwinkel, Bewegungsumfang und Tempo ablesen. Keine fremden Bilder nachzeichnen, keine Ansicht oder Figur übernehmen.
2. `node tools/figures/build.mjs --only <datei|familie|zeile>` meldet Fehler: Glied erreicht das Ziel nicht, Körper schwebt oder steckt im Gerät, Gewicht im Körper, Schwerpunkt neben den Füssen, Gelenk überdehnt, Zwischenhaltung nötig. Ziel sind null Meldungen; `ok` nur bei begründetem, sichtbar harmlosem Kontakt.
3. `node tools/figures/blatt.mjs <Ziel.png> <…>` zeichnet Anfang, Mitte, Ende und zwei weitere Ansichten. **Jede Zeile ansehen** (Bild lesen) und kritisch mit der echten Übung vergleichen: Start- und Endposition, Bewegungsumfang, Griff, Fussstellung, Rückenhaltung, Blick, Gewichtsbahn, Geräteposition, linke/rechte Seite. Varianten müssen sich sichtbar von der Grundübung unterscheiden.
4. Mehrere Haltungen, wenn der Weg nicht gerade ist: Stange um die Knie herum, Umgreifen, Schrittwechsel mit angehobenem Fuss, Kreisbewegung.
