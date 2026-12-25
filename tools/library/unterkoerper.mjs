// Kuratierte Bewegungen Beine und Gesäss. Format siehe build.mjs.
export default [
[{ id: 'squat-back', de: 'Kniebeuge', r: 'legs', pat: 'squat', p: 'quads', s: 'glutes hamstrings', sub: 'squat', an: 'quadriceps gluteus_maximus adductors erector_spinae', d: 2, f: .9,
  i: ['Stelle die Füsse etwa schulterbreit auf, die Zehen zeigen leicht nach aussen, und spanne den Rumpf an.', 'Beuge Hüfte und Knie gleichzeitig, bis die Oberschenkel mindestens waagrecht sind, und drücke dich über den ganzen Fuss hoch.', 'Die Knie folgen der Richtung der Zehen, der Rücken bleibt gerade.'] }, `
Kniebeuge|Back Squat|bb* sm*||squat;squats;barbell squat;kniebeugen;high bar squat
Low-Bar-Kniebeuge|Low-Bar Squat|bb!|d3 p:quads,glutes s:hamstrings,back||Die Stange liegt tiefer auf der hinteren Schulter, der Oberkörper neigt sich weiter vor.
Kniebeuge mit Pause|Paused Back Squat|bb|d3||Halte unten zwei Sekunden, ohne die Spannung zu verlieren.
Box Squat|Box Squat|bb* db|+box p:quads,glutes s:hamstrings||Setze dich kontrolliert auf die Kiste, ohne dich fallen zu lassen.
Pin Squat|Pin Squat|bb!|+rack d3||Starte jede Wiederholung aus den Sicherheitsablagen.
Kniebeuge mit erhöhten Fersen|Heel-Elevated Squat|bb db kb bw|s:glutes f.75|cyclist squat;fersenerhöhte kniebeuge|Eine kleine Erhöhung unter den Fersen lässt die Knie weiter nach vorne.
Kniebeuge mit Safety Bar|Safety Bar Squat|bb!|+safety_bar||
Tempo-Kniebeuge|Tempo Squat|bb kb|d2 f.8||Senke dich über drei bis vier Sekunden.
Kniebeuge mit Kurzhanteln neben dem Körper|Dumbbell Squat|db*!|d1 f.75|db squat;suitcase squat
Kniebeugenmaschine|Machine Squat|ma!|d1 f.75|pendulum squat;v-squat
Belt Squat|Belt Squat|ma!|d1 f.7 s:glutes|gürtelkniebeuge|Das Gewicht hängt an der Hüfte und entlastet den Rücken.`],
[{ id: 'squat-front', de: 'Frontkniebeuge', r: 'legs', pat: 'squat', p: 'quads', s: 'glutes core', sub: 'squat', an: 'quadriceps gluteus_maximus transversus_abdominis', d: 2, f: .75,
  i: ['Halte das Gewicht vor dem Körper auf Brust- oder Schulterhöhe und richte dich auf.', 'Gehe mit aufrechtem Oberkörper tief in die Kniebeuge und drücke dich über den ganzen Fuss hoch.', 'Die Ellbogen bleiben oben, der obere Rücken rundet nicht.'] }, `
Frontkniebeuge|Front Squat|bb* db* k2* kb sm|d3|db front squat;front squats;double kettlebell front squat
Goblet Squat|Goblet Squat|kb* d1*|d1 f.65|goblet kniebeuge;dumbbell goblet squat;kettlebell goblet squat
Goblet Squat mit Pause|Paused Goblet Squat|d1 kb|f.65||Halte unten zwei bis drei Sekunden.
Goblet Squat mit erhöhten Fersen|Heel-Elevated Goblet Squat|d1 kb|f.65|
Goblet Squat auf die Bank|Goblet Box Squat|d1 kb|+bench d1 f.6|
Anderthalb-Wiederholungen Goblet Squat|1.5-Rep Goblet Squat|d1 kb|f.7||Gehe tief, halb hoch, wieder tief und erst dann ganz hoch.
Zercher-Kniebeuge|Zercher Squat|bb!|d3 f.85|zercher squat|Die Stange liegt in den Ellbeugen.
Landmine-Kniebeuge|Landmine Squat|lm!|d1 f.65|
Einarmige Frontkniebeuge|Single-Arm Racked Squat|kb d1|uni d2 f.65||Das Gewicht liegt nur auf einer Schulter, der Rumpf gleicht aus.
Überkopfkniebeuge|Overhead Squat|bb* db kb|d3 s:glutes,core,front_delts f.8|overhead squat|Die gestreckten Arme halten das Gewicht über dem Kopf.`],
[{ id: 'squat-wide', de: 'Sumo-Kniebeuge', r: 'legs', pat: 'squat', p: 'quads glutes', s: 'hamstrings', sub: 'squat', an: 'quadriceps gluteus_maximus adductors', d: 1, f: .7,
  i: ['Stelle die Füsse deutlich breiter als schulterbreit, die Zehen zeigen nach aussen.', 'Senke die Hüfte senkrecht nach unten und schiebe die Knie nach aussen, dann drücke dich hoch.', 'Der Oberkörper bleibt aufrecht.'] }, `
Sumo-Kniebeuge|Sumo Squat|d1* kb bb bw sm||dumbbell sumo squat;plié squat;plie squat;breite kniebeuge
Sumo-Kniebeuge mit Pulsieren|Sumo Squat Pulse|bw d1|f.5|
Sumo-Kniebeuge auf Erhöhungen|Deficit Sumo Squat|d1 kb|+box d2|`],
[{ id: 'squat-bw', de: 'Kniebeuge ohne Gewicht', r: 'legs', pat: 'squat', p: 'quads', s: 'glutes', sub: 'squat', an: 'quadriceps gluteus_maximus', d: 1, f: .4,
  i: ['Stelle dich hüft- bis schulterbreit hin und strecke die Arme nach vorne.', 'Gehe so tief in die Kniebeuge, wie die Fersen am Boden bleiben, und richte dich wieder auf.', 'Die Knie zeigen in Richtung der Zehen.'] }, `
Kniebeuge mit Körpergewicht|Bodyweight Squat|bw*||air squat
Kniebeuge mit Band|Banded Squat|ba!|bwt f.5||Stehe auf dem Band und führe es über die Schultern.
Hindu-Kniebeuge|Hindu Squat|bw|d2||Die Fersen lösen sich, die Knie gehen weit nach vorne.
Kniebeuge im Schlingentrainer|Suspension Squat|tr!|f.35|trx squat|Die Griffe helfen beim Gleichgewicht.
Prisoner Squat|Prisoner Squat|bw|||Die Hände liegen am Hinterkopf, das hält den Oberkörper aufrecht.
Sissy Squat|Sissy Squat|bw*|d3 f.55 s:|sissy squats|Knie nach vorne schieben und den Oberkörper mit gestreckter Hüfte zurücklehnen. Halte dich zu Beginn fest.
Wall Ball|Wall Ball|mb!|p:quads,front_delts s:glutes,triceps d2 f.65|wandball|Wirf den Ball aus der Kniebeuge hoch an die Wand und fange ihn in der nächsten.`],
[{ id: 'squat-jump', de: 'Sprünge', r: 'legs', pat: 'squat', p: 'quads', s: 'glutes calves', sub: 'jump', an: 'quadriceps gluteus_maximus calves', d: 2, f: .55, pow: 1,
  i: ['Gehe zügig in eine leichte Kniebeuge und schwinge die Arme zurück.', 'Springe kräftig ab und lande weich auf dem ganzen Fuss mit gebeugten Knien.', 'Beende den Satz, sobald Sprunghöhe oder Landung schlechter werden.'] }, `
Sprungkniebeuge|Jump Squat|bw* db||squat jump;strecksprung
Box Jump|Box Jump|bw*|+box|kastensprung|Steige zurück auf den Boden, statt herunterzuspringen.
Standweitsprung|Broad Jump|bw||
Depth Jump|Depth Jump|bw|+box d3 f.65|tiefsprung|Trete von der Kiste und springe nach kurzem Bodenkontakt sofort ab.
Wechselsprung im Ausfallschritt|Jumping Lunge|bw*|uni f.65|jump lunge;split jump|Wechsle in der Luft die Beine.
Hocksprung|Tuck Jump|bw|f.6|
Skater-Sprung|Skater Jump|bw|uni p:glutes,quads s:calves|speed skater|Springe seitlich von einem Bein auf das andere.
Einbeiniger Box Jump|Single-Leg Box Jump|bw|+box uni d3|
Pogo-Sprünge|Pogo Jump|bw|p:calves s: f.35 d1||Kurze Sprünge aus dem Sprunggelenk mit fast gestreckten Knien.
Seilspringen|Jump Rope|bw*|+rope p:calves s: f.35 d1 time|springseil;skipping rope`],
[{ id: 'leg-press', de: 'Beinpresse', r: 'legs', pat: 'squat', p: 'quads', s: 'glutes', sub: 'squat', an: 'quadriceps gluteus_maximus', d: 1, f: .7,
  i: ['Setze dich so, dass Rücken und Gesäss vollständig anliegen, und stelle die Füsse hüftbreit auf.', 'Senke das Gewicht, bis die Knie etwa 90 Grad oder mehr gebeugt sind, und drücke es weg.', 'Das Gesäss bleibt am Polster, die Knie werden oben nicht hart durchgestreckt.'] }, `
Beinpresse|Leg Press|ma*!||legpress;beinpressen
Beinpresse mit hoher Fussstellung|High-Foot Leg Press|ma!|p:glutes,quads s:hamstrings|
Einbeinige Beinpresse|Single-Leg Leg Press|ma!|uni f.55|
Hackenschmidt-Kniebeuge|Hack Squat|ma*!|f.8 d2|hack squat;hackenschmidt|`],
[{ id: 'split-squat', de: 'Split Squat', r: 'legs', pat: 'lunge', p: 'quads glutes', s: 'hamstrings', sub: 'lunge', an: 'quadriceps gluteus_maximus gluteus_medius adductors', d: 2, f: .65, uni: 1,
  i: ['Stelle dich in eine weite Schrittstellung, das Gewicht liegt vor allem auf dem vorderen Fuss.', 'Senke das hintere Knie senkrecht Richtung Boden und drücke dich über den vorderen Fuss hoch.', 'Die Füsse bleiben stehen, das vordere Knie zeigt in Richtung der Zehen.'] }, `
Split Squat|Split Squat|bw* db* bb kb k2 sm||ausfallschritt stationär;split squats
ATG Split Squat|ATG Split Squat|bw db|p:quads s:glutes,hamstrings f.6|atg split squat;knees over toes split squat|Das vordere Knie schiebt weit über die Zehen, die Ferse bleibt am Boden.
Bulgarian Split Squat|Bulgarian Split Squat|bw* db* bb kb k2 sm|+bench d3 f.85|dumbbell bulgarian split squat;bss;rear foot elevated split squat;bulgarische kniebeuge|Der hintere Fuss liegt erhöht auf der Bank.
Bulgarian Split Squat im Schlingentrainer|Suspension Split Squat|tr!|d3 f.6|
Split Squat mit erhöhtem Vorderfuss|Front-Foot-Elevated Split Squat|bw db|+step|
Split Squat Halten|Split Squat Hold|bw db|time iso f.45|iso lunge hold|Halte die tiefste Position.`],
[{ id: 'lunge', de: 'Ausfallschritt', r: 'legs', pat: 'lunge', p: 'quads glutes', s: 'hamstrings', sub: 'lunge', an: 'quadriceps gluteus_maximus gluteus_medius adductors', d: 1, f: .65, uni: 1,
  i: ['Stehe aufrecht mit hüftbreiten Füssen und spanne den Rumpf an.', 'Mache einen kontrollierten Schritt, senke das hintere Knie fast bis zum Boden und drücke dich zurück oder weiter.', 'Setze den Fuss ruhig auf und halte das Knie in einer Linie mit den Zehen.'] }, `
Ausfallschritt nach vorne|Forward Lunge|bw* db* bb kb||lunge;lunges;ausfallschritte
Ausfallschritt nach hinten|Reverse Lunge|bw* db* bb kb* k2 sm||dumbbell reverse lunge;rückwärtiger ausfallschritt
Gehende Ausfallschritte|Walking Lunge|bw* db* bb k2|f.75|walking lunges
Defizit-Ausfallschritt nach hinten|Deficit Reverse Lunge|db bb|+step d2 f.75||Du stehst auf einer kleinen Erhöhung und gehst dadurch tiefer.
Ausfallschritt mit Goblet-Griff|Goblet Reverse Lunge|kb d1||goblet lunge
Überkopf-Ausfallschritt|Overhead Lunge|db kb bb pl|d3 s:hamstrings,core,front_delts|
Ausfallschritt nach hinten mit Kniehub|Reverse Lunge to Knee Drive|bw db|d2|
Ausfallschritt mit Rotation|Lunge with Rotation|mb d1|s:hamstrings,core||Drehe den Oberkörper unten zum vorderen Bein.
Ausfallschritt mit Gleitscheibe|Slider Reverse Lunge|sl!|bwt|
Ausfallschritt im Schlingentrainer|Suspension Lunge|tr!|d2|trx lunge|Der hintere Fuss hängt in der Schlaufe.`],
[{ id: 'lunge-lateral', de: 'Seitlicher Ausfallschritt', r: 'legs', pat: 'lunge', p: 'quads glutes', s: 'hamstrings', sub: 'lunge', an: 'quadriceps gluteus_maximus gluteus_medius adductors', d: 2, f: .55, uni: 1,
  i: ['Stehe aufrecht und verlagere das Gewicht auf ein Bein.', 'Schiebe die Hüfte nach hinten und beuge das belastete Bein, das andere bleibt lang.', 'Der ganze Fuss bleibt am Boden, das Knie zeigt in Richtung der Zehen.'] }, `
Seitlicher Ausfallschritt|Lateral Lunge|bw* db kb d1||side lunge;seitausfallschritt
Cossack Squat|Cossack Squat|bw* kb|d3|cossack squat;kosakenkniebeuge|Bleibe tief und wechsle breitbeinig von Seite zu Seite.
Curtsy Lunge|Curtsy Lunge|bw db kb|p:glutes s:quads,hamstrings|knicks-ausfallschritt|Der hintere Fuss kreuzt hinter das Standbein.
Seitlicher Ausfallschritt mit Gleitscheibe|Slider Lateral Lunge|sl!|bwt|`],
[{ id: 'step-up', de: 'Step-up', r: 'legs', pat: 'lunge', p: 'quads glutes', s: 'hamstrings', sub: 'lunge', an: 'quadriceps gluteus_maximus gluteus_medius', d: 1, f: .6, uni: 1, need: 'box',
  i: ['Stelle einen Fuss vollständig auf eine stabile Erhöhung.', 'Drücke dich mit dem oberen Bein hoch und senke dich langsam wieder ab.', 'Stosse dich mit dem unteren Fuss möglichst wenig ab.'] }, `
Step-up|Step-Up|bw* db* bb kb||step ups;aufsteigen
Seitlicher Step-up|Lateral Step-Up|bw db||
Step-down|Step-Down|bw* db|d2 f.45|abwärtssteigen|Senke die freie Ferse langsam zum Boden, ohne sie zu belasten.
Hoher Step-up|High Step-Up|bw db|d2 p:glutes s:quads,hamstrings|
Step-up mit Kniehub|Step-Up to Knee Drive|bw db|d2|
Peterson Step-up|Peterson Step-Up|bw|p:quads s: f.35|patrick step up|Du stehst seitlich auf dem Ballen, die Ferse senkt sich beim Hochkommen.`],
[{ id: 'single-leg-squat', de: 'Einbeinige Kniebeuge', r: 'legs', pat: 'squat', p: 'quads glutes', s: 'hamstrings', sub: 'lunge', an: 'quadriceps gluteus_maximus gluteus_medius', d: 3, f: .65, uni: 1,
  i: ['Stehe auf einem Bein und strecke die Arme zum Ausgleich nach vorne.', 'Senke dich langsam ab, so tief du die Kontrolle behältst, und drücke dich hoch.', 'Das Knie zeigt in Richtung der Zehen und knickt nicht nach innen.'] }, `
Pistol Squat|Pistol Squat|bw* kb||einbeinige kniebeuge;pistols|Das freie Bein bleibt gestreckt vor dem Körper.
Pistol Squat mit Unterstützung|Assisted Pistol Squat|bw tr|d2 f.5||Halte dich fest und hilf nur so viel wie nötig.
Einbeinige Kniebeuge auf die Bank|Single-Leg Box Squat|bw db|+bench d2 f.5|
Shrimp Squat|Shrimp Squat|bw|||Halte den hinteren Fuss mit der Hand und senke das Knie zum Boden.
Skater Squat|Skater Squat|bw db|||Das hintere Knie berührt fast den Boden, der Fuss bleibt frei.`],
[{ id: 'wall-sit', de: 'Wandsitzen', r: 'legs', pat: 'isometrie', p: 'quads', s: 'glutes', sub: 'squat_iso', an: 'quadriceps', d: 1, f: .4, iso: 1, time: 1,
  i: ['Lehne den Rücken an die Wand und rutsche hinunter, bis die Knie etwa 90 Grad gebeugt sind.', 'Halte die Position und atme gleichmässig.', 'Die Hände stützen nicht auf den Oberschenkeln.'] }, `
Wandsitzen|Wall Sit|bw* pl d1||wall sits;wandsitz
Einbeiniges Wandsitzen|Single-Leg Wall Sit|bw|uni d3 f.5|
Spanish Squat Halten|Spanish Squat Hold|ba!|d2||Das Band liegt in den Kniekehlen und erlaubt einen senkrechten Oberkörper.`],
[{ id: 'leg-extension', de: 'Beinstrecken', r: 'legs', pat: 'squat', p: 'quads', s: '', sub: 'quad_iso', an: 'quadriceps', d: 1, f: .4, iso: 1,
  i: ['Richte dich so ein, dass das Kniegelenk auf Höhe des Drehpunkts liegt.', 'Strecke die Knie kontrolliert, halte oben kurz und senke langsam.', 'Das Gesäss bleibt sitzen, es wird nicht geschwungen.'] }, `
Beinstrecker|Leg Extension|ma*! ca ba||leg extensions;beinstrecken;quad extension
Einbeiniger Beinstrecker|Single-Leg Leg Extension|ma! ca|uni|
Reverse Nordic Curl|Reverse Nordic Curl|bw*|d2 f.45 s:core|reverse nordic;umgekehrter nordic|Knie am Boden, Hüfte gestreckt, langsam nach hinten lehnen.
Terminal Knee Extension|Terminal Knee Extension|ba! ca|uni f.2|tke|Strecke das leicht gebeugte Knie gegen den Zug von vorne.`],
[{ id: 'deadlift', de: 'Kreuzheben', r: 'legs', pat: 'hip_hinge', p: 'glutes hamstrings', s: 'back quads', sub: 'hinge', an: 'gluteus_maximus hamstrings erector_spinae quadriceps trapezius_upper', d: 2, f: .95,
  i: ['Stelle dich dicht an das Gewicht, greife es und bringe den Rücken in eine gerade, gespannte Position.', 'Drücke die Beine in den Boden, führe das Gewicht nah am Körper hoch und strecke die Hüfte.', 'Schultern und Hüfte steigen gleichzeitig, der Rücken rundet nicht.'] }, `
Kreuzheben|Deadlift|bb* tb* db kb* k2 sm||conventional deadlift;kreuzheben klassisch;hex bar deadlift
Sumo-Kreuzheben|Sumo Deadlift|bb* kb* d1 k2|p:glutes s:hamstrings,quads,back f.85|kettlebell sumo deadlift;sumo deadlifts|Breiter Stand, die Arme greifen zwischen den Beinen.
Kreuzheben mit Pause|Paused Deadlift|bb|d3||Stoppe kurz unter dem Knie eine bis zwei Sekunden.
Defizit-Kreuzheben|Deficit Deadlift|bb|+step d3||Du stehst leicht erhöht, der Weg wird länger.
Kreuzheben aus dem Rack|Rack Pull|bb!|+rack p:back,glutes s:hamstrings f.8|rack pulls;block pull|Starte auf Kniehöhe.
Snatch-Grip-Kreuzheben|Snatch-Grip Deadlift|bb!|d3 p:back,hamstrings s:glutes,quads|
Koffer-Kreuzheben|Suitcase Deadlift|d1 kb|uni p:glutes,core s:hamstrings,quads f.65|suitcase deadlift|Das Gewicht steht nur auf einer Seite, der Oberkörper bleibt gerade.
Landmine-Kreuzheben|Landmine Deadlift|lm!|d1 f.7|
Kreuzheben mit Band|Banded Deadlift|ba!|bwt d1 f.5|`],
[{ id: 'rdl', de: 'Rumänisches Kreuzheben', r: 'legs', pat: 'hip_hinge', p: 'hamstrings', s: 'glutes back', sub: 'hinge', an: 'hamstrings gluteus_maximus erector_spinae', d: 2, f: .75,
  i: ['Stehe aufrecht mit leicht gebeugten Knien und halte das Gewicht nah am Körper.', 'Schiebe die Hüfte nach hinten, bis du eine Dehnung in der Oberschenkelrückseite spürst, und strecke die Hüfte wieder.', 'Das Gewicht gleitet nah an den Beinen entlang. Gehe nur so tief, wie der Rücken gerade bleibt, der Kniewinkel verändert sich kaum.'] }, `
Rumänisches Kreuzheben|Romanian Deadlift|bb* db* kb* k2 sm ca ba tb d1||rdl;dumbbell romanian deadlift;kettlebell romanian deadlift;rdls
Rumänisches Kreuzheben mit Pause|Paused Romanian Deadlift|bb db|d2||Halte in der Dehnung zwei Sekunden.
Kreuzheben mit gestreckten Beinen|Stiff-Leg Deadlift|bb db|d3|stiff legged deadlift;gestrecktes kreuzheben|Die Knie sind fast gestreckt, das Gewicht geht bis kurz vor den Boden.
Rumänisches Kreuzheben in Schrittstellung|B-Stance Romanian Deadlift|db kb bb|uni f.6|kickstand rdl;b stance rdl|Der hintere Fuss dient nur der Balance.
Good Morning|Good Morning|bb* ba sm|d3 f.7|guten morgen übung|Das Gewicht liegt auf dem oberen Rücken.
Good Morning sitzend|Seated Good Morning|bb|+bench d3 p:back s:hamstrings,glutes|
Cable Pull-Through|Cable Pull-Through|ca*! ba|p:glutes s:hamstrings d1 f.5|pull through|Der Zug läuft zwischen den Beinen nach hinten.
Jefferson Curl|Jefferson Curl|bw* kb d1 bb|d3 f.35 p:hamstrings s:back|jefferson curls|Rolle die Wirbelsäule langsam Wirbel für Wirbel ab und auf. Beginne sehr leicht.`],
[{ id: 'rdl-single', de: 'Einbeiniges Kreuzheben', r: 'legs', pat: 'hip_hinge', p: 'hamstrings glutes', s: 'back', sub: 'hinge', an: 'hamstrings gluteus_maximus gluteus_medius erector_spinae', d: 3, f: .55, uni: 1,
  i: ['Stehe auf einem leicht gebeugten Bein und spanne den Rumpf an.', 'Neige den Oberkörper nach vorne, während das freie Bein nach hinten steigt, und richte dich wieder auf.', 'Halte die Hüfte parallel zum Boden, sie dreht nicht auf.'] }, `
Einbeiniges Kreuzheben|Single-Leg Romanian Deadlift|bw* db* kb* d1 bb lm ca||kettlebell single-leg deadlift;single leg rdl;single leg deadlift;einbeiniges rdl
Einbeiniges Kreuzheben mit Abstützen|Supported Single-Leg Romanian Deadlift|d1 kb|d2||Halte dich mit der freien Hand fest.
Standwaage|Warrior III Hold|bw|time iso f.3|single leg balance hinge;flieger`],
[{ id: 'swing', de: 'Kettlebell Swing', r: 'legs', pat: 'hip_hinge', p: 'glutes hamstrings', s: 'back core', sub: 'hinge', an: 'gluteus_maximus hamstrings erector_spinae', d: 2, f: .65, pow: 1,
  i: ['Stelle dich schulterbreit hin und schwinge das Gewicht zwischen den Beinen nach hinten.', 'Strecke die Hüfte explosiv, sodass das Gewicht bis auf Brusthöhe fliegt, und lass es zurückpendeln.', 'Die Kraft kommt aus der Hüfte, die Arme führen nur.'] }, `
Kettlebell Swing|Kettlebell Swing|kb*!||kettlebell swings;kb swing;russian swing
Einarmiger Kettlebell Swing|Single-Arm Kettlebell Swing|kb*!|uni|one arm swing
Alternierender Kettlebell Swing|Alternating Kettlebell Swing|kb!|uni d3||Wechsle die Hand am höchsten Punkt.
Amerikanischer Kettlebell Swing|American Kettlebell Swing|kb!|d3 s:back,core,front_delts||Das Gewicht schwingt bis über den Kopf. Nur mit guter Schulterbeweglichkeit.
Doppelter Kettlebell Swing|Double Kettlebell Swing|k2!|d3 f.8|
Seitlicher Kettlebell Swing|Kettlebell Side Swing|kb!|d3 p:glutes s:hamstrings,core f.55|kb side swing;lateral swing
Dead-Stop Swing|Dead-Stop Kettlebell Swing|kb!|||Setze das Gewicht nach jeder Wiederholung ab.
Kurzhantel-Swing|Dumbbell Swing|d1!||
Banded Swing|Banded Hip Swing|ba!|bwt d1 f.4|`],
[{ id: 'hip-thrust', de: 'Hip Thrust', r: 'legs', pat: 'hip_hinge', p: 'glutes', s: 'hamstrings', sub: 'glute', an: 'gluteus_maximus hamstrings', d: 1, f: .55, need: 'bench',
  i: ['Lehne den oberen Rücken an die Bank und stelle die Füsse so auf, dass die Unterschenkel oben senkrecht stehen.', 'Strecke die Hüfte, bis Oberkörper und Oberschenkel eine Linie bilden, halte kurz und senke ab.', 'Halte das Kinn leicht zur Brust und die Rippen unten.'] }, `
Hip Thrust|Hip Thrust|bb* d1* bw* sm ma kb ba||dumbbell hip thrust;hip thrusts;hüftstossen
Einbeiniger Hip Thrust|Single-Leg Hip Thrust|bw* d1|uni d2 f.45|
Hip Thrust mit Pause|Paused Hip Thrust|bb d1|||Halte oben drei Sekunden.
Hip Thrust in Schrittstellung|B-Stance Hip Thrust|d1 bb|uni d2|
Frog Hip Thrust|Frog Hip Thrust|bw d1|f.4 s:||Die Fusssohlen liegen aneinander, die Knie zeigen nach aussen.`],
[{ id: 'glute-bridge', de: 'Hüftbrücke', r: 'legs', pat: 'hip_hinge', p: 'glutes', s: 'hamstrings', sub: 'glute', an: 'gluteus_maximus hamstrings', d: 1, f: .35,
  i: ['Lege dich auf den Rücken und stelle die Füsse hüftbreit nahe am Gesäss auf.', 'Hebe die Hüfte, bis Schultern, Hüfte und Knie eine Linie bilden, halte kurz und senke ab.', 'Drücke über die Fersen und spanne das Gesäss bewusst an.'] }, `
Hüftbrücke|Glute Bridge|bw* d1* bb kb ba||glute bridges;beckenheben;bridge
Einbeinige Hüftbrücke|Single-Leg Glute Bridge|bw* d1|uni d2 f.4|einbeiniges beckenheben
Hüftbrücke mit Marsch|Glute Bridge March|bw|s:hamstrings,core||Hebe abwechselnd einen Fuss, ohne dass die Hüfte absinkt.
Frog Pump|Frog Pump|bw d1|s: f.3||Fusssohlen aneinander, kurze schnelle Hüftstreckungen.
Hüftbrücke mit erhöhten Füssen|Feet-Elevated Glute Bridge|bw|+bench p:glutes,hamstrings s: d2 f.45|
Hüftbrücke Halten|Glute Bridge Hold|bw|time iso|`],
[{ id: 'glute-kickback', de: 'Hüftstrecken', r: 'legs', pat: 'hip_hinge', p: 'glutes', s: 'hamstrings', sub: 'glute', an: 'gluteus_maximus', d: 1, f: .25, iso: 1, uni: 1,
  i: ['Stütze dich stabil ab und spanne den Bauch an.', 'Führe ein Bein aus der Hüfte nach hinten, bis das Gesäss voll angespannt ist, und kehre langsam zurück.', 'Der untere Rücken bleibt ruhig, das Becken kippt nicht.'] }, `
Kickback im Vierfüsslerstand|Quadruped Glute Kickback|bw* ba||donkey kick;donkey kicks;esel-kick
Kickback im Stehen|Standing Glute Kickback|ca* ba ma||cable kickback;gluteus maschine
Hüftstrecken in Bauchlage|Prone Hip Extension|bw||
Umgekehrte Hyperextension|Reverse Hyperextension|bw* ma|+bench -uni p:glutes,hamstrings s:back|reverse hyper|Der Oberkörper liegt auf, die Beine heben sich gemeinsam.`],
[{ id: 'back-extension', de: 'Rückenstrecker', r: 'back', pat: 'hip_hinge', p: 'back', s: 'glutes hamstrings', sub: 'back_ext', an: 'erector_spinae gluteus_maximus hamstrings multifidus', d: 1, f: .4,
  i: ['Richte dich so ein, dass die Hüfte frei beugen kann.', 'Senke den Oberkörper mit geradem Rücken und hebe ihn, bis der Körper eine Linie bildet.', 'Überstrecke den Rücken am höchsten Punkt nicht.'] }, `
Rückenstrecken an der Bank|Back Extension|bw* pl|+hyper_bench|hyperextension;hyperextensions;rückenstrecker
Hüftbetontes Rückenstrecken|45-Degree Hip Extension|bw d1|+hyper_bench p:glutes,hamstrings s:back|45 degree hyper|Der obere Rücken bleibt leicht rund, die Bewegung kommt nur aus der Hüfte.
Einbeiniges Rückenstrecken|Single-Leg Back Extension|bw|+hyper_bench uni d2|
Rückenstrecken in Bauchlage|Lying Back Extension|bw*|f.25|lying back extension;prone back extension;cobra lift|Du liegst am Boden und hebst nur den Oberkörper.
Superman|Superman|bw*|f.25|supermans|Hebe Arme und Beine gleichzeitig, halte kurz.
Rückenstrecken auf dem Gymnastikball|Stability Ball Back Extension|gb!||
Rückenstrecker-Maschine|Machine Back Extension|ma!|s: f.45|lower back machine
Rückenstrecken Halten|Back Extension Hold|bw|+hyper_bench time iso|biering-sorensen hold;sorensen
Schwimmer in Bauchlage|Prone Swimmer|bw|f.2 s:rear_delts|prone swimmer;prone swimmers|Führe die gestreckten Arme in einem weiten Bogen von vorne nach hinten.`],
[{ id: 'leg-curl', de: 'Beinbeugen', r: 'legs', pat: 'hip_hinge', p: 'hamstrings', s: '', sub: 'ham_iso', an: 'hamstrings calves', d: 1, f: .4, iso: 1,
  i: ['Richte dich so ein, dass das Kniegelenk frei beugen kann und die Hüfte stabil liegt.', 'Ziehe die Fersen Richtung Gesäss und strecke die Knie langsam wieder.', 'Die Hüfte bleibt ruhig und weicht nicht nach oben aus.'] }, `
Beinbeuger liegend|Lying Leg Curl|ma*! ca d1 ba||leg curl;hamstring curl;beinbeuger;beincurl
Beinbeuger sitzend|Seated Leg Curl|ma*! ba||seated hamstring curl
Beinbeuger stehend|Standing Leg Curl|ma! ca ba|uni|
Beinbeuger auf dem Gymnastikball|Stability Ball Leg Curl|gb*!|s:glutes,core d2|swiss ball leg curl|Halte die Hüfte oben, während du den Ball heranrollst.
Beinbeuger mit Gleitscheiben|Slider Leg Curl|sl*!|s:glutes,core d2 bwt|sliding leg curl|Halte die Hüfte oben, die Fersen gleiten weg und zurück.
Beinbeuger im Schlingentrainer|Suspension Leg Curl|tr!|s:glutes,core d2|trx hamstring curl
Nordic Curl|Nordic Hamstring Curl|bw*|+anchor_feet d3 f.65|nordic curl;nordic hamstring;nordics|Knie am Boden, Füsse fixiert, langsam nach vorne senken und mit den Händen abfangen.
Nordic Curl mit Bandunterstützung|Band-Assisted Nordic Curl|ba!|+anchor_feet bwt d2 f.5|
Glute-Ham Raise|Glute-Ham Raise|bw|+ghd d3 s:glutes f.65|ghr`],
[{ id: 'calf-standing', de: 'Wadenheben stehend', r: 'legs', pat: 'isometrie', p: 'calves', s: '', sub: 'calf', an: 'calves', d: 1, f: .25, iso: 1, reps: 1,
  i: ['Stelle die Fussballen auf den Boden oder eine Stufe, die Knie sind fast gestreckt.', 'Drücke dich so hoch wie möglich auf die Zehenspitzen, halte kurz und senke die Fersen langsam.', 'Nutze den vollen Weg und federe unten nicht.'] }, `
Wadenheben stehend|Standing Calf Raise|bw* db* bb ma* sm k2 kb||calf raise;calf raises;dumbbell calf raise;wadenheben;db calf raise
Einbeiniges Wadenheben|Single-Leg Calf Raise|bw* d1*|uni|einbeiniges wadenheben
Wadenheben auf der Stufe|Deficit Calf Raise|bw db|+step||Die Fersen sinken unter die Höhe der Stufe.
Wadenheben an der Beinpresse|Leg Press Calf Raise|ma!||calf press
Donkey Calf Raise|Donkey Calf Raise|ma bw|||Der Oberkörper ist nach vorne gebeugt, das dehnt die Wade stärker.
Wadenheben mit Pause oben|Paused Calf Raise|bw db|||Halte oben zwei bis drei Sekunden.
Wadenheben Halten|Calf Raise Hold|bw|time|`],
[{ id: 'calf-seated', de: 'Wadenheben sitzend', r: 'legs', pat: 'isometrie', p: 'calves', s: '', sub: 'calf', an: 'calves', d: 1, f: .2, iso: 1, reps: 1,
  i: ['Setze dich mit rechtwinklig gebeugten Knien hin, das Gewicht liegt knapp hinter den Knien.', 'Hebe die Fersen so hoch wie möglich und senke sie langsam.', 'Die gebeugten Knie verlagern die Arbeit auf den tieferen Schollenmuskel.'] }, `
Wadenheben sitzend|Seated Calf Raise|ma*! db* bb kb|+bench|seated calf raises`],
[{ id: 'tibialis', de: 'Schienbein', r: 'legs', pat: 'isometrie', p: '', s: '', sub: 'tib', an: 'calves', d: 1, f: .15, iso: 1, reps: 1, noan: 1,
  i: ['Lehne dich an eine Wand oder setze dich, die Fersen bleiben am Boden.', 'Ziehe die Zehen kräftig Richtung Schienbein und senke sie langsam.', 'Arbeite mit vielen ruhigen Wiederholungen.'] }, `
Tibialis Raise an der Wand|Wall Tibialis Raise|bw*||tib raise;schienbeinheben
Tibialis Raise mit Widerstand|Loaded Tibialis Raise|ba kb||`],
[{ id: 'hip-abduction', de: 'Abduktion', r: 'legs', pat: 'lunge', p: 'glutes', s: '', sub: 'abd', an: 'gluteus_medius', d: 1, f: .2, iso: 1,
  i: ['Richte Becken und Oberkörper ruhig und stabil aus.', 'Bewege das Bein aus der Hüfte nach aussen, halte kurz und kehre langsam zurück.', 'Das Becken kippt nicht mit.'] }, `
Abduktionsmaschine|Hip Abduction Machine|ma*!||abduktoren;hip abduction
Abduktion im Stehen|Standing Hip Abduction|ca ba bw|uni|
Beinheben in Seitlage|Side-Lying Hip Abduction|bw* ba|uni|side leg raise;seitliches beinheben
Clamshell|Clamshell|bw* ba*|uni|clam shell;muschel|Die Füsse bleiben zusammen, das obere Knie öffnet sich.
Seitliches Gehen mit Band|Lateral Band Walk|ba*!|bwt uni|monster walk;band walk
Fire Hydrant|Fire Hydrant|bw ba|uni|fire hydrants|Hebe im Vierfüsslerstand das gebeugte Bein zur Seite.
Seitstütz mit Clamshell und Hüftheben|Side Plank Clamshell Hip Raise|bw|uni p:glutes,core d2 f.3|side plank clamshell hip raise
Abduktion sitzend|Seated Hip Abduction|ba||`],
[{ id: 'hip-adduction', de: 'Adduktion', r: 'legs', pat: 'lunge', p: '', s: '', sub: 'add', an: 'adductors', d: 1, f: .25, iso: 1,
  i: ['Richte Becken und Oberkörper ruhig und stabil aus.', 'Führe das Bein gegen den Widerstand zur Körpermitte und lass langsam nach.', 'Beginne leicht, die Innenseite der Oberschenkel reagiert schnell mit Muskelkater.'] }, `
Adduktionsmaschine|Hip Adduction Machine|ma*!||adduktoren;hip adduction
Adduktion im Stehen|Standing Hip Adduction|ca ba|uni|
Adduktion in Seitlage|Side-Lying Hip Adduction|bw|uni|
Copenhagen Plank|Copenhagen Plank|bw*|+bench uni d3 f.4 time s:core|copenhagen adduction;kopenhagener|Das obere Bein liegt auf der Bank und trägt die Hüfte.
Copenhagen Plank mit gebeugtem Knie|Short-Lever Copenhagen Plank|bw|+bench uni d2 f.3 time s:core|
Ball zusammendrücken|Adductor Squeeze|mb!|time f.15||Drücke den Ball zwischen den Knien fest zusammen.`],
[{ id: 'hip-flexion', de: 'Hüftbeugen', r: 'legs', pat: 'core_flexion', p: '', s: 'core', sub: 'hipflex', an: 'hip_flexors', d: 1, f: .2, iso: 1, uni: 1,
  i: ['Stehe oder sitze aufrecht und spanne den Bauch an.', 'Ziehe ein Knie gegen den Widerstand hoch, halte kurz und senke langsam.', 'Der Oberkörper bleibt aufrecht und lehnt sich nicht zurück.'] }, `
Kniehub im Stehen|Standing Hip Flexion|ca ba kb|||Das Gewicht hängt am Fuss oder das Band liegt um beide Füsse.
Beinheben sitzend mit gestreckten Beinen|Seated Straight-Leg Lift|bw|d2|seated leg lift|Hebe das gestreckte Bein im Langsitz vom Boden.
Psoas-Marsch|Psoas March|ba!|bwt|`],
];
