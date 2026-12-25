// Kuratierte Bewegungen Oberkörper. Zeilenformat siehe build.mjs:
// Deutsch | Englisch | Geräte (* = verbreitet, ! = Gerät nicht in den Namen) | Zusätze | Aliase ; getrennt | Hinweis zur Variante
export default [
// ── Brust ──
[{ id: 'press-flat', de: 'Bankdrücken', r: 'chest', pat: 'horizontal_push', p: 'chest', s: 'triceps front_delts', sub: 'press_h', an: 'pectoralis_major triceps deltoid_anterior', d: 2, f: .75, need: 'bench',
  i: ['Lege dich flach auf die Bank, stelle die Füsse fest auf und ziehe die Schulterblätter nach hinten unten.', 'Senke das Gewicht kontrolliert bis auf Höhe der unteren Brust und drücke es wieder hoch, bis die Arme fast gestreckt sind.', 'Halte die Unterarme senkrecht und die Schulterblätter an der Bank. Die Oberarme stehen schräg zum Rumpf (mit Kurzhanteln etwa 45 bis 60 Grad), nicht rechtwinklig. Kurzhanteln drehen unten leicht ein und oben wieder quer, das Handgelenk bleibt gerade über dem Unterarm.'] }, `
Bankdrücken|Bench Press|bb* db* sm ca kb k2 ba||flat bench;flachbankdrücken
Brustpresse|Chest Press|ma*!|d1|brustmaschine;machine bench press|Stelle den Sitz so ein, dass die Griffe auf Höhe der mittleren Brust liegen.
Einarmiges Bankdrücken|Single-Arm Bench Press|d1 kb ca|uni s:triceps,front_delts,core|one arm bench press|Spanne den Rumpf an, damit der Körper nicht zur belasteten Seite kippt.
Bankdrücken mit neutralem Griff|Neutral-Grip Bench Press|db*||hammer press;db flat hammer press;hammergriff bankdrücken|Die Handflächen zeigen zueinander.
Bankdrücken im breiten Griff|Wide-Grip Bench Press|bb||
Bankdrücken mit Pause|Paused Bench Press|bb db|d3||Halte das Gewicht eine bis zwei Sekunden ruhig auf Brusthöhe, ohne die Spannung zu verlieren.
Bankdrücken mit erhöhten Füssen|Feet-Up Bench Press|bb db|||Die Füsse sind angehoben, der Rücken bleibt flach. Wähle weniger Gewicht als sonst.
Larsen Press|Larsen Press|bb!|d3||Die Beine liegen gestreckt in der Luft und helfen nicht mit.
Spoto Press|Spoto Press|bb!|d3||Stoppe das Gewicht wenige Zentimeter über der Brust.
Alternierendes Bankdrücken|Alternating Bench Press|db|uni||Eine Hantel bleibt oben, während die andere Seite arbeitet.
Squeeze Press|Dumbbell Squeeze Press|db!|f.6|hex press;zusammengedrücktes bankdrücken|Drücke die Hanteln über den ganzen Weg fest gegeneinander.`],
[{ id: 'press-incline', de: 'Schrägbankdrücken', r: 'chest', pat: 'horizontal_push', p: 'chest', s: 'front_delts triceps', sub: 'press_h', an: 'pectoralis_major deltoid_anterior triceps', d: 2, f: .7, need: 'bench',
  i: ['Stelle die Bank auf etwa 30 Grad und ziehe die Schulterblätter nach hinten unten.', 'Senke das Gewicht zur oberen Brust und drücke es senkrecht nach oben.', 'Die Hüfte bleibt auf der Bank, die Ellbogen zeigen schräg nach unten und nicht ganz zur Seite.'] }, `
Schrägbankdrücken|Incline Bench Press|bb* db* sm* ca kb k2||incline press
Schrägbankpresse|Incline Chest Press|ma!|d1|
Einarmiges Schrägbankdrücken|Single-Arm Incline Bench Press|d1 kb|uni s:front_delts,triceps,core|
Schrägbankdrücken mit neutralem Griff|Neutral-Grip Incline Bench Press|db||incline hammer press|Die Handflächen zeigen zueinander.
Flaches Schrägbankdrücken (15 Grad)|Low-Incline Bench Press|db bb|||Schon eine Stufe über flach genügt, das verschiebt die Arbeit leicht zur oberen Brust.
Schrägbankdrücken mit Pause|Paused Incline Bench Press|bb db|d3||Halte das Gewicht unten eine bis zwei Sekunden ruhig.`],
[{ id: 'press-decline', de: 'Negativbankdrücken', r: 'chest', pat: 'horizontal_push', p: 'chest', s: 'triceps', sub: 'press_h', an: 'pectoralis_major triceps', d: 2, f: .7, need: 'bench',
  i: ['Fixiere die Beine an der leicht nach unten geneigten Bank.', 'Senke das Gewicht zur unteren Brust und drücke es senkrecht nach oben.', 'Lass dir das Gewicht beim Heben und Ablegen wenn möglich reichen.'] }, `
Negativbankdrücken|Decline Bench Press|bb db sm||decline press
Negativbankpresse|Decline Chest Press|ma!|d1|`],
[{ id: 'press-floor', de: 'Bodendrücken', r: 'chest', pat: 'horizontal_push', p: 'chest', s: 'triceps front_delts', sub: 'press_h', an: 'pectoralis_major triceps deltoid_anterior', d: 1, f: .65,
  i: ['Lege dich mit angestellten Beinen auf den Boden und halte das Gewicht über der Brust.', 'Senke die Arme, bis die Oberarme den Boden sanft berühren, und drücke wieder hoch.', 'Setze die Oberarme leise ab, ohne die Spannung aufzugeben.'] }, `
Bodendrücken|Floor Press|bb db* kb k2||bankdrücken am boden
Einarmiges Bodendrücken|Single-Arm Floor Press|d1 kb|uni s:triceps,front_delts,core|
Bodendrücken mit neutralem Griff|Neutral-Grip Floor Press|db|p:chest,triceps s:front_delts|
Bodendrücken in der Hüftbrücke|Glute Bridge Floor Press|db kb|s:triceps,front_delts,glutes||Halte die Hüfte während des ganzen Satzes oben.`],
[{ id: 'press-standing', de: 'Stehendes Brustdrücken', r: 'chest', pat: 'horizontal_push', p: 'chest', s: 'triceps front_delts core', sub: 'press_h', an: 'pectoralis_major triceps deltoid_anterior', d: 1, f: .5,
  i: ['Stelle dich in leichter Schrittstellung auf und spanne den Rumpf an.', 'Drücke die Griffe von der Brust nach vorne, bis die Arme fast gestreckt sind, und führe sie kontrolliert zurück.', 'Der Oberkörper bleibt ruhig und dreht nicht mit.'] }, `
Brustdrücken im Stehen|Standing Chest Press|ca ba*||standing press
Einarmiges Brustdrücken im Stehen|Standing Single-Arm Chest Press|ca ba|uni|
Landmine-Brustdrücken|Landmine Chest Press|lm!|||Beide Hände umfassen das Ende der Stange auf Brusthöhe.
Svend Press|Svend Press|pl!|f.3 s:front_delts|plate pinch press|Drücke die Scheiben fest zwischen den Handflächen zusammen.`],
[{ id: 'pushup', de: 'Liegestütz', r: 'chest', pat: 'horizontal_push', p: 'chest', s: 'triceps front_delts core', sub: 'press_h', an: 'pectoralis_major triceps deltoid_anterior serratus_anterior', d: 1, f: .5,
  i: ['Stütze dich mit gestreckten Armen auf, der Körper bildet von Kopf bis Ferse eine Linie.', 'Senke die Brust kontrolliert Richtung Boden und drücke dich wieder hoch.', 'Spanne Bauch und Gesäss an, damit die Hüfte nicht durchhängt.'] }, `
Liegestütz|Push-Up|bw*||pushup;press up;liegestützen
Liegestütz auf den Knien|Knee Push-Up|bw|f.35|kneeling push up;frauenliegestütz|Von Kopf bis Knie bleibt der Körper gerade.
Liegestütz mit erhöhten Händen|Incline Push-Up|bw|f.35 +box|schräge liegestütze|Je höher die Hände stehen, desto leichter wird die Übung.
Liegestütz an der Wand|Wall Push-Up|bw|f.2|wandliegestütz
Liegestütz mit erhöhten Füssen|Decline Push-Up|bw*|d2 f.55 +box|feet elevated push up|Die Füsse stehen erhöht, das verschiebt die Arbeit zur oberen Brust.
Breiter Liegestütz|Wide Push-Up|bw|||Die Hände stehen deutlich weiter als schulterbreit.
Enger Liegestütz|Close-Grip Push-Up|bw|p:triceps,chest s:front_delts,core|narrow push up|Die Hände stehen schulterbreit oder etwas enger, die Ellbogen bleiben am Körper.
Diamant-Liegestütz|Diamond Push-Up|bw*|p:triceps,chest s:front_delts,core d2|diamond push up;triangle push up|Daumen und Zeigefinger bilden unter der Brust eine Raute.
Liegestütz mit Pause|Paused Push-Up|bw|d2||Halte unten zwei Sekunden, ohne abzulegen.
Liegestütz mit Handabheben|Hand-Release Push-Up|bw|d2||Lege unten kurz ab, hebe die Hände und drücke dich dann ohne Schwung hoch.
Defizit-Liegestütz|Deficit Push-Up|bw|d2 f.55 +pushup_bars|liegestütz auf griffen|Die erhöhten Griffe erlauben mehr Tiefe. Gehe nur so tief, wie die Schulter schmerzfrei mitmacht.
Archer-Liegestütz|Archer Push-Up|bw|d3 f.65 uni||Verlagere das Gewicht auf einen Arm, der andere bleibt gestreckt.
Typewriter-Liegestütz|Typewriter Push-Up|bw|d3 f.7||Bewege die Brust unten von einer Hand zur anderen.
Einarmiger Liegestütz|One-Arm Push-Up|bw|d3 f.75 uni||Stelle die Füsse weit auseinander und halte die Hüfte parallel zum Boden.
Explosiver Liegestütz|Plyometric Push-Up|bw|d3 f.65|plyo push up;clap push up;klatsch-liegestütz|Drücke dich so kräftig ab, dass die Hände den Boden verlassen, und lande weich.
Spiderman-Liegestütz|Spiderman Push-Up|bw|d2||Ziehe beim Senken ein Knie seitlich zum Ellbogen.
Liegestütz mit Schultertippen|Shoulder-Tap Push-Up|bw|d2 p:chest,core s:triceps,front_delts||Tippe oben abwechselnd an die gegenüberliegende Schulter, die Hüfte bleibt ruhig.
T-Liegestütz|T Push-Up|bw|d2 p:chest,core s:triceps,front_delts||Drehe dich oben in den Seitstütz und strecke einen Arm zur Decke.
Liegestütz mit einem Bein|Single-Leg Push-Up|bw|d2 uni||Ein Fuss bleibt während des Satzes in der Luft.
Hindu-Liegestütz|Hindu Push-Up|bw|d2 s:front_delts,triceps,back||Starte mit hoher Hüfte und tauche in einem Bogen nach vorne durch.
Pseudo-Planche-Liegestütz|Pseudo Planche Push-Up|bw|d3 p:chest,front_delts s:triceps,core f.65||Die Hände stehen auf Hüfthöhe, die Schultern weit vor den Händen.
Liegestütz mit Widerstand|Resisted Push-Up|ba|d2 f.6 bwt||Das Band läuft über den oberen Rücken und wird unter den Händen fixiert.
Liegestütz im Schlingentrainer|Suspension Push-Up|tr!|d2 f.55|trx push up;ringe liegestütz|Die Griffe bleiben nahe am Körper, der Rumpf stabilisiert.
Liegestütz an Ringen|Ring Push-Up|ri!|d3 f.6||Drehe die Ringe oben leicht nach aussen.
Liegestütz mit Händen auf dem Medizinball|Medicine Ball Push-Up|mb!|d3 p:chest,triceps s:front_delts,core bwt|
Scapula-Liegestütz|Scapular Push-Up|bw|d1 f.15 s:core|push up plus;schulterblatt-liegestütz|Die Arme bleiben gestreckt. Bewege nur die Schulterblätter zusammen und auseinander.`],
[{ id: 'fly', de: 'Fliegende', r: 'chest', pat: 'horizontal_push', p: 'chest', s: 'front_delts', sub: 'fly', an: 'pectoralis_major deltoid_anterior', d: 1, f: .4, iso: 1,
  i: ['Beginne mit fast gestreckten Armen vor der Brust und leicht gebeugten Ellbogen.', 'Öffne die Arme in einem weiten Bogen, bis du eine Dehnung in der Brust spürst, und führe sie im gleichen Bogen zusammen.', 'Der Winkel im Ellbogen bleibt gleich, sonst wird daraus ein Drücken.'] }, `
Fliegende|Chest Fly|db*+bench ca+bench||flys;butterfly mit kurzhanteln;flat fly|
Fliegende auf der Schrägbank|Incline Chest Fly|db* ca|+bench|incline fly
Fliegende auf der Negativbank|Decline Chest Fly|db|+bench|
Fliegende am Boden|Floor Chest Fly|db||floor fly|Der Boden begrenzt die Tiefe und schont die Schulter.
Einarmige Fliegende am Boden|Single-Arm Floor Fly|d1|uni|db side floor fly;side floor fly
Kniende Fliegende|Kneeling Chest Fly|db||db kneeling chest fly
Butterfly|Pec Deck Fly|ma*!||pec deck;butterflymaschine;machine fly|Stelle die Griffe auf Brusthöhe ein.
Kabelzug-Crossover|Cable Crossover|ca*!||cable fly;crossover;kabelkreuzen|Die Rollen stehen auf Schulterhöhe.
Crossover von oben nach unten|High-to-Low Cable Fly|ca*!||decline cable fly|Die Rollen stehen oben, die Hände treffen sich vor der Hüfte.
Crossover von unten nach oben|Low-to-High Cable Fly|ca*!||incline cable fly|Die Rollen stehen unten, die Hände treffen sich auf Augenhöhe.
Einarmiges Crossover|Single-Arm Cable Fly|ca!|uni|
Fliegende im Stehen|Standing Chest Fly|ba||band fly
Fliegende im Schlingentrainer|Suspension Fly|tr!|d3 f.5 s:front_delts,core|trx fly
Fliegende an Ringen|Ring Fly|ri!|d3 f.6 s:front_delts,core|`],
[{ id: 'dip', de: 'Dips', r: 'chest', pat: 'vertical_push', p: 'chest triceps', s: 'front_delts', sub: 'press_h', an: 'pectoralis_major triceps deltoid_anterior', d: 2, f: .7,
  i: ['Stütze dich mit gestreckten Armen auf und ziehe die Schultern von den Ohren weg.', 'Senke dich, bis die Oberarme etwa parallel zum Boden sind, und drücke dich wieder hoch.', 'Gehe nur so tief, wie es ohne Zug vorne in der Schulter möglich ist.'] }, `
Dips für die Brust|Chest Dip|bw*|+dip_bars|barrendips;dips am barren|Neige den Oberkörper nach vorne und lass die Ellbogen leicht nach aussen gehen.
Dips für den Trizeps|Triceps Dip|bw*|+dip_bars p:triceps s:chest,front_delts|parallel bar dips|Halte den Oberkörper aufrecht und die Ellbogen nahe am Körper.
Unterstützte Dips|Assisted Dip|ma!|assisted d1 f.5|dipmaschine mit unterstützung|Je mehr Unterstützung eingestellt ist, desto leichter wird die Übung.
Dips mit Bandunterstützung|Band-Assisted Dip|ba!|+dip_bars d1 f.5 bwt|
Dips an Ringen|Ring Dip|ri!|d3 f.8|
Negative Dips|Negative Dip|bw|+dip_bars|exzentrische dips|Steige oben ein und senke dich über drei bis fünf Sekunden.
Bankdips|Bench Dip|bw*|+bench p:triceps s:chest,front_delts d1 f.4|dips an der bank|Die Hände stehen hinter dir auf der Bank, das Gesäss bleibt nahe an der Kante.
Dipmaschine sitzend|Seated Dip Machine|ma!|d1 f.5 p:triceps s:chest|`],
// ── Rücken ──
[{ id: 'row-free', de: 'Vorgebeugtes Rudern', r: 'back', pat: 'horizontal_pull', p: 'back', s: 'biceps rear_delts', sub: 'row', an: 'latissimus_dorsi rhomboids trapezius_middle biceps deltoid_posterior', d: 2, f: .7,
  i: ['Beuge die Hüfte mit geradem Rücken, bis der Oberkörper deutlich nach vorne geneigt ist.', 'Ziehe das Gewicht Richtung Bauchnabel, führe die Ellbogen nach hinten und senke es kontrolliert.', 'Halte den Rücken neutral und den Oberkörper ruhig, ohne Schwung zu holen.'] }, `
Vorgebeugtes Rudern|Bent-Over Row|bb* db* ez kb k2 sm ba ca||db bent over row;barbell row;langhantelrudern;rudern vorgebeugt
Vorgebeugtes Rudern im Untergriff|Underhand Bent-Over Row|bb db ez||yates row;reverse grip row;supinated row|Die Handflächen zeigen nach vorne, der Bizeps hilft stärker mit.
Pendlay-Rudern|Pendlay Row|bb!|d3|pendlay row|Der Oberkörper ist waagrecht, das Gewicht ruht zwischen den Wiederholungen am Boden.
T-Bar-Rudern|T-Bar Row|lm*!||t bar row;t-stange rudern|Du stehst über der Stange und ziehst mit einem engen Griff.
Meadows-Rudern|Meadows Row|lm!|uni d3|meadows row|Du stehst seitlich zum Stangenende und ziehst einarmig.
Rudern mit weitem Griff|Wide-Grip Bent-Over Row|bb db|p:back,rear_delts s:biceps||Ziehe eher zur Brust, die Ellbogen gehen nach aussen.
Rudern mit Trap Bar|Trap Bar Row|tb!||
Gorilla-Rudern|Gorilla Row|k2!|uni||Zwei Kettlebells stehen am Boden, du ziehst abwechselnd und stützt dich auf der anderen ab.
Renegade-Rudern|Renegade Row|db* k2|p:back,core s:biceps,rear_delts d3 uni|dumbbell renegade row;rudern im liegestütz|Halte die Liegestützposition und die Hüfte parallel zum Boden.
Alternierendes Rudern|Alternating Bent-Over Row|db k2|uni|`],
[{ id: 'row-single', de: 'Einarmiges Rudern', r: 'back', pat: 'horizontal_pull', p: 'back', s: 'biceps rear_delts', sub: 'row', an: 'latissimus_dorsi rhomboids trapezius_middle biceps deltoid_posterior', d: 1, f: .5, uni: 1,
  i: ['Stütze dich mit einer Hand ab und halte den Rücken gerade und fast waagrecht.', 'Ziehe den Ellbogen Richtung Hüfte, bis er knapp über dem Rumpf steht, und lass den Arm danach ganz lang werden.', 'Schulter und Hüfte bleiben parallel zum Boden, der Oberkörper dreht nicht auf.'] }, `
Einarmiges Rudern|Single-Arm Row|d1* kb|+bench|db single arm row;one arm row;kurzhantelrudern einarmig
Einarmiges Rudern ohne Bank|Single-Arm Row, Split Stance|d1 kb||split stance row|Stütze dich mit der freien Hand auf dem vorderen Oberschenkel ab.
Kroc-Rudern|Kroc Row|d1!|+bench d3 f.65|kroc row|Schweres Rudern mit hoher Wiederholungszahl und etwas freierer Ausführung.
Dead-Stop-Rudern|Dead-Stop Row|d1|+bench||Lege das Gewicht nach jeder Wiederholung am Boden ab.
Einarmiges Rudern am tiefen Kabel|Single-Arm Low Cable Row|ca!||
Einarmiges Rudern im Stehen|Standing Single-Arm Row|ba ca|s:biceps,rear_delts,core|`],
[{ id: 'row-supported', de: 'Brustgestütztes Rudern', r: 'back', pat: 'horizontal_pull', p: 'back', s: 'biceps rear_delts', sub: 'row', an: 'latissimus_dorsi rhomboids trapezius_middle biceps deltoid_posterior', d: 1, f: .55,
  i: ['Lege die Brust auf das Polster, sodass der untere Rücken entlastet ist.', 'Ziehe die Ellbogen nach hinten, bis die Schulterblätter zusammenkommen, und lass die Arme kontrolliert lang werden.', 'Die Brust bleibt während des ganzen Satzes am Polster.'] }, `
Brustgestütztes Rudern|Chest-Supported Row|db* bb kb|+bench|incline bench row;rudern auf der schrägbank
Brustgestütztes Rudern mit weiten Ellbogen|Chest-Supported Wide Row|db|+bench p:back,rear_delts s:biceps|
Seal-Rudern|Seal Row|bb! db|+bench d2|bankziehen;bench pull|Du liegst bäuchlings auf einer erhöhten flachen Bank.
Rudermaschine mit Brustpolster|Machine Row|ma*!||hammer strength row;iso row;rudern an der maschine
T-Bar-Rudern mit Brustpolster|Chest-Supported T-Bar Row|ma!||`],
[{ id: 'row-cable', de: 'Kabelrudern', r: 'back', pat: 'horizontal_pull', p: 'back', s: 'biceps rear_delts', sub: 'row', an: 'latissimus_dorsi rhomboids trapezius_middle biceps deltoid_posterior', d: 1, f: .5,
  i: ['Setze dich aufrecht hin, die Knie sind leicht gebeugt und der Rücken ist gerade.', 'Ziehe den Griff zum Bauch und führe die Schulterblätter zusammen, danach die Arme kontrolliert strecken.', 'Lehne dich höchstens leicht mit, die Bewegung kommt aus Schulter und Arm.'] }, `
Kabelrudern sitzend mit engem Griff|Seated Cable Row|ca*!||rudern am kabelzug;close grip seated row
Kabelrudern sitzend mit weitem Griff|Wide-Grip Seated Cable Row|ca!|p:back,rear_delts s:biceps|
Kabelrudern sitzend im Untergriff|Underhand Seated Cable Row|ca!||
Einarmiges Kabelrudern sitzend|Single-Arm Seated Cable Row|ca!|uni|
Rudern sitzend|Seated Row|ba||band rudern sitzend|Das Band läuft um die Füsse.`],
[{ id: 'row-inverted', de: 'Umgekehrtes Rudern', r: 'back', pat: 'horizontal_pull', p: 'back', s: 'biceps rear_delts core', sub: 'row', an: 'latissimus_dorsi rhomboids trapezius_middle biceps deltoid_posterior', d: 1, f: .5,
  i: ['Hänge dich mit gestreckten Armen unter die Haltepunkte, der Körper bildet eine gerade Linie.', 'Ziehe die Brust zu den Händen und senke dich kontrolliert.', 'Je waagrechter der Körper liegt, desto schwerer wird die Übung.'] }, `
Umgekehrtes Rudern|Inverted Row|bw*|+low_bar|australian pull up;bodyweight row;body row;klimmzug waagrecht
Umgekehrtes Rudern mit erhöhten Füssen|Feet-Elevated Inverted Row|bw|+low_bar +box d2 f.6|
Umgekehrtes Rudern im Untergriff|Underhand Inverted Row|bw|+low_bar|
Rudern im Schlingentrainer|Suspension Row|tr*!||trx row;trx rudern
Einarmiges Rudern im Schlingentrainer|Single-Arm Suspension Row|tr!|uni d3 f.55|
Rudern an Ringen|Ring Row|ri!||
Rudern mit Handtuch an der Tür|Towel Door Row|bw|+towel f.35||Prüfe zuerst, dass die Tür sicher verriegelt ist und zu dir hin nicht aufgehen kann.`],
[{ id: 'pulldown', de: 'Latzug', r: 'back', pat: 'vertical_pull', p: 'back', s: 'biceps rear_delts', sub: 'pull_v', an: 'latissimus_dorsi teres_major biceps trapezius_lower', d: 1, f: .5,
  i: ['Fixiere die Oberschenkel unter dem Polster und greife die Stange mit gestreckten Armen.', 'Ziehe die Stange zur oberen Brust, die Ellbogen gehen nach unten, und lass sie langsam wieder hoch.', 'Lehne dich nur leicht zurück und ziehe nie hinter den Nacken.'] }, `
Latzug|Lat Pulldown|ca*!||lat pulldown;latziehen;lat pull;latzug breit
Latzug mit engem Griff|Close-Grip Lat Pulldown|ca*!||
Latzug mit neutralem Griff|Neutral-Grip Lat Pulldown|ca!||
Latzug im Untergriff|Underhand Lat Pulldown|ca!|p:back s:biceps|reverse grip pulldown;supinated pulldown
Einarmiger Latzug|Single-Arm Lat Pulldown|ca*!|uni|
Latzug kniend|Kneeling Lat Pulldown|ca! ba||latzug mit band|Du kniest vor der hoch befestigten Verankerung.
Latzugmaschine|Machine Lat Pulldown|ma!||`],
[{ id: 'pullup', de: 'Klimmzug', r: 'back', pat: 'vertical_pull', p: 'back', s: 'biceps rear_delts', sub: 'pull_v', an: 'latissimus_dorsi teres_major biceps trapezius_lower', d: 3, f: .75, need: 'pullup_bar',
  i: ['Hänge dich mit gestreckten Armen an die Stange und ziehe die Schultern nach unten.', 'Ziehe dich hoch, bis das Kinn über der Stange ist, und lass dich kontrolliert ab.', 'Spanne Bauch und Gesäss an, damit der Körper nicht pendelt.'] }, `
Klimmzug|Pull-Up|bw*||pullup;klimmzüge;klimmzug obergriff
Klimmzug im Untergriff|Chin-Up|bw*|p:back,biceps s:rear_delts|chinup;chin up;kammgriff klimmzug|Die Handflächen zeigen zu dir.
Klimmzug mit neutralem Griff|Neutral-Grip Pull-Up|bw*||hammer grip pull up;parallelgriff klimmzug
Klimmzug mit weitem Griff|Wide-Grip Pull-Up|bw||
Klimmzug mit engem Griff|Close-Grip Pull-Up|bw||
Unterstützter Klimmzug|Assisted Pull-Up|ma!|-pullup_bar assisted d1 f.5|klimmzugmaschine;gravitron|Je mehr Unterstützung eingestellt ist, desto leichter wird die Übung.
Klimmzug mit Bandunterstützung|Band-Assisted Pull-Up|ba!|bwt d1 f.55|bandklimmzug|Das Band hängt an der Stange und trägt Knie oder Fuss.
Negativer Klimmzug|Negative Pull-Up|bw*|d2 f.65|exzentrischer klimmzug|Steige oben ein und lass dich über drei bis fünf Sekunden ab.
Klimmzug zur Brust|Chest-to-Bar Pull-Up|bw|f.8|
Klimmzug mit Pause|Paused Pull-Up|bw|f.8||Halte oben zwei Sekunden.
Archer-Klimmzug|Archer Pull-Up|bw|uni f.85||Ziehe dich zu einer Hand, der andere Arm bleibt fast gestreckt.
L-Sit-Klimmzug|L-Sit Pull-Up|bw|p:back,core s:biceps f.85||Die gestreckten Beine bleiben waagrecht.
Handtuch-Klimmzug|Towel Pull-Up|bw|+towel f.8||Zwei Handtücher über der Stange fordern zusätzlich den Griff.
Klimmzug an Ringen|Ring Pull-Up|ri!|-pullup_bar|
Muscle-Up|Bar Muscle-Up|bw|p:back,triceps s:chest,biceps,core f1||Ein kräftiger Zug geht direkt in den Stütz über.
Muscle-Up an Ringen|Ring Muscle-Up|ri!|-pullup_bar p:back,triceps s:chest,biceps,core f1|
Commando-Klimmzug|Commando Pull-Up|bw|uni||Du stehst längs zur Stange und ziehst den Kopf abwechselnd links und rechts vorbei.`],
[{ id: 'hang', de: 'Hängen', r: 'back', pat: 'isometrie', p: 'back', s: '', sub: 'grip', an: 'forearms latissimus_dorsi', d: 1, f: .2, need: 'pullup_bar', iso: 1, time: 1,
  i: ['Greife die Stange fest und hebe die Füsse vom Boden.', 'Halte die Position ruhig und atme gleichmässig weiter.', 'Beende den Satz, bevor der Griff unkontrolliert aufgeht.'] }, `
Aushängen|Dead Hang|bw*||hängen an der stange;passive hang|Lass Schultern und Rücken lang werden.
Aktives Hängen|Active Hang|bw|||Ziehe die Schulterblätter nach unten, die Arme bleiben gestreckt.
Einarmiges Hängen|One-Arm Dead Hang|bw|uni d3 f.3|
Halten in der Klimmzugposition|Flexed-Arm Hang|bw|p:back,biceps s: d2 f.4|chin over bar hold|Das Kinn bleibt über der Stange.`],
[{ id: 'scap-pull', de: 'Schulterblattziehen', r: 'back', pat: 'vertical_pull', p: 'back', s: '', sub: 'scap', an: 'trapezius_lower latissimus_dorsi rhomboids', d: 1, f: .2, iso: 1,
  i: ['Halte die Arme während der ganzen Übung gestreckt.', 'Ziehe nur die Schulterblätter nach unten und zusammen, halte kurz und gib wieder nach.', 'Die Bewegung ist klein, der Rest des Körpers bleibt ruhig.'] }, `
Scapula-Klimmzug|Scapular Pull-Up|bw|+pullup_bar|scap pull up;schulterblatt-klimmzug
Schulterblattziehen am Latzug|Scapular Pulldown|ca!||`],
[{ id: 'lat-iso', de: 'Überzüge', r: 'back', pat: 'vertical_pull', p: 'back', s: 'chest triceps', sub: 'pull_v', an: 'latissimus_dorsi teres_major pectoralis_major', d: 1, f: .4, iso: 1,
  i: ['Halte die Arme fast gestreckt, die Ellbogen bleiben leicht gebeugt.', 'Führe das Gewicht in einem grossen Bogen von oberhalb des Kopfes Richtung Körper und wieder zurück.', 'Halte die Rippen unten, damit der untere Rücken nicht ins Hohlkreuz geht.'] }, `
Überzug auf der Bank|Pullover|d1* bb ez kb|+bench|db lat pullover;db pullover;lat pullover
Überzug am Boden|Floor Pullover|d1 kb||
Latdrücken mit gestreckten Armen|Straight-Arm Pulldown|ca* ba|p:back s:triceps|straight arm lat pulldown;latdrücken;gestreckter latzug|Du stehst leicht vorgebeugt vor der Verankerung.
Einarmiges Latdrücken|Single-Arm Straight-Arm Pulldown|ca|uni p:back s:triceps|
Überzugmaschine|Machine Pullover|ma!||nautilus pullover`],
[{ id: 'shrug', de: 'Schulterheben', r: 'back', pat: 'vertical_pull', p: 'back', s: '', sub: 'shrug', an: 'trapezius_upper forearms', d: 1, f: .4, iso: 1,
  i: ['Stehe aufrecht und halte das Gewicht mit gestreckten Armen.', 'Ziehe die Schultern senkrecht Richtung Ohren, halte kurz und senke langsam ab.', 'Lass die Schultern nicht kreisen und die Arme passiv.'] }, `
Schulterheben|Shrug|bb* db* tb sm ca kb k2 ba||db shrug;shrugs;nackenziehen
Schulterheben hinter dem Körper|Behind-the-Back Shrug|bb sm||
Schulterheben auf der Schrägbank|Incline Shrug|db|+bench||Mit der Brust auf der Schrägbank arbeitet der mittlere Trapez stärker mit.
Schulterheben über Kopf|Overhead Shrug|bb db|d2 s:front_delts||Die gestreckten Arme halten das Gewicht über dem Kopf.`],
[{ id: 'rear-delt', de: 'Hintere Schulter', r: 'shoulders', pat: 'horizontal_pull', p: 'rear_delts', s: 'back', sub: 'rear', an: 'deltoid_posterior rhomboids trapezius_middle', d: 1, f: .3, iso: 1,
  i: ['Bringe den Oberkörper in eine stabile Position und halte die Ellbogen leicht gebeugt.', 'Führe die Arme seitlich nach aussen, bis die Oberarme fast auf Schulterhöhe sind, und kehre langsam zurück.', 'Die Bewegung kommt aus dem Schultergelenk, die Schulterblätter bleiben möglichst ruhig. Wähle ein leichtes Gewicht und vermeide Schwung.'] }, `
Reverse Fly vorgebeugt|Reverse Fly|db* ca ba||bent over reverse fly;rear delt fly;db rear delt fly;db reverse fly;vorgebeugtes seitheben
Reverse Fly auf der Schrägbank|Chest-Supported Reverse Fly|db*|+bench|incline reverse fly
Reverse Fly sitzend|Seated Reverse Fly|db|+bench|
Reverse Butterfly|Reverse Pec Deck|ma*!||rear delt machine;reverse butterfly;butterfly reverse
Reverse Fly am Kabelkreuz|Cable Rear Delt Fly|ca*!||kabel reverse fly|Greife kreuzweise, die Arme öffnen sich auf Schulterhöhe.
Einarmiger Reverse Fly|Single-Arm Reverse Fly|d1 ca|uni|
Reverse Fly im Schlingentrainer|Suspension Reverse Fly|tr!|d2 f.4|trx reverse fly
Band auseinanderziehen|Band Pull-Apart|ba*!||pull apart;band pull aparts|Halte das Band mit gestreckten Armen auf Schulterhöhe.
Face Pull|Face Pull|ca* ba* db||db face pull;facepull;gesichtsziehen|Ziehe zum Gesicht, die Ellbogen bleiben auf Schulterhöhe und die Hände drehen nach hinten.
Seitliche Reverse Fly liegend|Side-Lying Reverse Fly|d1|uni|side lying rear delt raise|Du liegst auf der Seite und hebst den oberen Arm.
Armstrecken nach hinten im Stehen|Standing Outward Extension|db||db standing outward extension
Rudern zur hinteren Schulter|Rear Delt Row|db bb|s:back,biceps f.45|rear delt row|Die Ellbogen gehen im rechten Winkel vom Körper weg.`],
[{ id: 'y-raise', de: 'Y-Heben', r: 'back', pat: 'vertical_pull', p: 'back', s: 'rear_delts', sub: 'rear', an: 'trapezius_lower trapezius_middle deltoid_posterior', d: 1, f: .2, iso: 1,
  i: ['Lege oder stütze die Brust ab und strecke die Arme.', 'Hebe die Arme mit den Daumen nach oben in die angegebene Form, halte kurz und senke langsam.', 'Ziehe die Schultern von den Ohren weg, leichtes oder gar kein Gewicht genügt.'] }, `
Y-Heben in Bauchlage|Prone Y Raise|bw*||lying prone y raise;y raise
T-Heben in Bauchlage|Prone T Raise|bw|p:rear_delts s:back|t raise
W-Heben in Bauchlage|Prone W Raise|bw|p:rear_delts s:back|w raise
Y-Heben auf der Schrägbank|Incline Y Raise|db|+bench|
Y-Heben im Stehen|Standing Y Raise|ca ba||
Y-Heben im Schlingentrainer|Suspension Y Raise|tr!|d2|trx y`],
// ── Schultern ──
[{ id: 'press-overhead', de: 'Schulterdrücken', r: 'shoulders', pat: 'vertical_push', p: 'front_delts', s: 'side_delts triceps', sub: 'press_v', an: 'deltoid_anterior deltoid_lateral triceps', d: 2, f: .65,
  i: ['Halte das Gewicht zwischen Schulter und Ohr, die Ellbogen zeigen schräg nach vorne. Spanne Bauch und Gesäss an.', 'Drücke senkrecht nach oben, bis die Arme gestreckt sind, und senke kontrolliert in die Ausgangsposition.', 'Halte die Rippen unten, damit der untere Rücken nicht ins Hohlkreuz ausweicht.'] }, `
Schulterdrücken im Stehen|Overhead Press|bb* db* k2 ba ez|s:side_delts,triceps,core|military press;ohp;db overhead press;db double overhead press;überkopfdrücken
Schulterdrücken sitzend|Seated Shoulder Press|db* bb sm* k2|+bench|seated overhead press;db shoulder press
Schulterpresse|Shoulder Press|ma*!|d1|schultermaschine;machine shoulder press
Schulterdrücken mit neutralem Griff|Neutral-Grip Shoulder Press|db|s:side_delts,triceps,core||Die Handflächen zeigen zueinander, das ist für viele Schultern angenehmer.
Einarmiges Schulterdrücken|Single-Arm Overhead Press|d1* kb* ca|uni f.5 s:side_delts,triceps,core|db single overhead press;kettlebell overhead press;kettlebell press;one arm shoulder press
Alternierendes Schulterdrücken|Alternating Shoulder Press|db k2|uni f.6|
Arnold Press|Arnold Press|db*!|p:front_delts,side_delts s:triceps|db arnold press;arnold drücken|Drehe die Handflächen beim Drücken von innen nach vorne.
Z-Press|Z Press|bb db* kb k2|d3 s:side_delts,triceps,core|db z-press;z press|Du sitzt mit gestreckten Beinen am Boden, ohne Lehne.
Push Press|Push Press|bb* db kb k2|d2 f.8 s:side_delts,triceps,quads,glutes|schwungdrücken|Gehe leicht in die Knie und gib dem Gewicht mit den Beinen Schwung.
Push Jerk|Push Jerk|bb db k2|d3 f.9 s:side_delts,triceps,quads,glutes|stossen|Tauche nach dem Abdruck unter das Gewicht und fange es mit gestreckten Armen.
Split Jerk|Split Jerk|bb!|d3 f.9 s:side_delts,triceps,quads,glutes||Fange das Gewicht in Schrittstellung.
Schulterdrücken halb kniend|Half-Kneeling Overhead Press|d1 kb|uni f.45 s:side_delts,triceps,core|
Schulterdrücken kniend|Tall-Kneeling Overhead Press|db kb|f.5 s:side_delts,triceps,core|
Landmine Press|Landmine Press|lm*!|uni f.5 s:chest,triceps,core d1||Drücke das Stangenende schräg nach vorne oben. Das schont die Schulter bei eingeschränkter Beweglichkeit.
Beidhändiger Landmine Press|Two-Hand Landmine Press|lm!|f.5 s:chest,triceps,core d1|
Bottoms-up Press|Bottoms-Up Press|kb!|uni d3 f.4 s:side_delts,triceps,core||Halte die Kettlebell kopfüber. Der Griff begrenzt das Gewicht.
Bradford Press|Bradford Press|bb!|d3 f.55||Führe die Stange knapp über den Kopf abwechselnd nach vorne und hinten.
Schulterdrücken mit Pause|Paused Overhead Press|bb db|d3|
Viking Press|Viking Press|lm! ma|f.6|
Pin Press über Kopf|Overhead Pin Press|bb!|+rack d3||Starte jede Wiederholung aus den Sicherheitsablagen.`],
[{ id: 'pike-press', de: 'Handstanddrücken', r: 'shoulders', pat: 'vertical_push', p: 'front_delts', s: 'triceps side_delts core', sub: 'press_v', an: 'deltoid_anterior triceps deltoid_lateral', d: 2, f: .6,
  i: ['Bringe die Hüfte hoch über die Schultern, die Arme sind gestreckt.', 'Senke den Kopf kontrolliert schräg vor die Hände und drücke dich wieder hoch.', 'Die Unterarme bleiben senkrecht, der Bauch ist angespannt.'] }, `
Pike-Liegestütz|Pike Push-Up|bw*||schulterliegestütz;pike push up
Pike-Liegestütz mit erhöhten Füssen|Elevated Pike Push-Up|bw|+box d3 f.65|
Handstand-Liegestütz an der Wand|Wall Handstand Push-Up|bw*|d3 f.8|hspu;handstand push up
Freier Handstand-Liegestütz|Freestanding Handstand Push-Up|bw|d3 f.9|
Negativer Handstand-Liegestütz|Negative Handstand Push-Up|bw|d3 f.7||Senke dich langsam ab und komme mit den Füssen wieder hoch.`],
[{ id: 'handstand', de: 'Handstand', r: 'shoulders', pat: 'isometrie', p: 'front_delts', s: 'core triceps', sub: 'handstand', an: 'deltoid_anterior trapezius_upper transversus_abdominis', d: 2, f: .4, time: 1, iso: 1,
  i: ['Stelle die Hände schulterbreit auf und strecke die Arme durch.', 'Schiebe den Boden aktiv weg und halte Bauch und Gesäss gespannt.', 'Steige kontrolliert ab, bevor die Arme nachgeben.'] }, `
Handstand an der Wand|Wall Handstand Hold|bw*||wall handstand;handstand halten
Handstand mit dem Bauch zur Wand|Chest-to-Wall Handstand|bw|d3|
Wall Walk|Wall Walk|bw|d3 f.6 bwt||Laufe mit den Füssen die Wand hoch und mit den Händen Richtung Wand, dann zurück.
Freier Handstand|Freestanding Handstand|bw|d3|
Krähe|Crow Pose|bw|d2 f.3 p:front_delts,core s:triceps|crow stand;kranich|Die Knie ruhen auf den Oberarmen.
Halten über Kopf|Overhead Hold|db kb bb|d1 f.35 s:side_delts,core||Halte das Gewicht mit gestreckten Armen ruhig über dem Kopf.`],
[{ id: 'lateral-raise', de: 'Seitheben', r: 'shoulders', pat: 'vertical_push', p: 'side_delts', s: '', sub: 'side', an: 'deltoid_lateral', d: 1, f: .3, iso: 1,
  i: ['Beuge die Ellbogen leicht und behalte diesen Winkel bei.', 'Hebe die Arme leicht schräg vor dem Körper zur Seite, bis sie knapp unter der Waagrechten sind, und senke sie langsam.', 'Führe mit den Ellbogen und ziehe die Schultern nicht zu den Ohren. Brauchst du Schwung, ist das Gewicht zu schwer.'] }, `
Seitheben|Lateral Raise|db* ca* ba ma||db lateral raise;side raise;lateral raises;seitheben kurzhantel
Seitheben sitzend|Seated Lateral Raise|db|+bench|
Einarmiges Seitheben|Single-Arm Lateral Raise|d1 ca* ba|uni|
Seitheben angelehnt|Leaning Lateral Raise|d1 ca|uni||Halte dich seitlich fest und lehne dich weg, so bleibt die Spannung unten höher.
Seitheben auf der Schrägbank|Incline Lateral Raise|d1|+bench uni||Du liegst seitlich auf der Schrägbank.
Seitheben im Liegen|Side-Lying Lateral Raise|d1|uni|
Seitheben brustgestützt|Chest-Supported Lateral Raise|db|+bench|
Seitheben mit gebeugten Armen|Bent-Arm Lateral Raise|db|||Der kürzere Hebel erlaubt etwas mehr Gewicht.
Seitheben mit Teilwiederholungen|Lateral Raise Partials|db|d2||Bewege ein schwereres Gewicht nur im unteren Drittel.
Seitheben über Kopf|Full-Range Lateral Raise|db|s:front_delts||Führe die Arme mit leichtem Gewicht bis über den Kopf.`],
[{ id: 'front-raise', de: 'Frontheben', r: 'shoulders', pat: 'vertical_push', p: 'front_delts', s: 'side_delts', sub: 'front', an: 'deltoid_anterior deltoid_lateral', d: 1, f: .3, iso: 1,
  i: ['Stehe aufrecht, die Ellbogen sind leicht gebeugt und das Gewicht liegt vor den Oberschenkeln.', 'Hebe das Gewicht nach vorne bis knapp unter Schulterhöhe und senke es langsam.', 'Spanne den Bauch an und lehne dich nicht zurück.'] }, `
Frontheben|Front Raise|db* bb pl ca ba kb||db front raise;frontheben kurzhantel
Alternierendes Frontheben|Alternating Front Raise|db|uni|
Einarmiges Frontheben|Single-Arm Front Raise|ca d1|uni|
Frontheben auf der Schrägbank|Incline Front Raise|db|+bench||Du liegst rücklings auf der Schrägbank, das verlängert den Weg.`],
[{ id: 'upright-row', de: 'Aufrechtes Rudern', r: 'shoulders', pat: 'vertical_pull', p: 'side_delts', s: 'back biceps', sub: 'side', an: 'deltoid_lateral trapezius_upper biceps', d: 2, f: .45,
  i: ['Stehe aufrecht und halte das Gewicht mit mindestens schulterbreitem Griff.', 'Ziehe die Ellbogen seitlich nach oben, höchstens bis auf Schulterhöhe, und senke langsam.', 'Brich ab, wenn es vorne in der Schulter klemmt, und wähle stattdessen Seitheben.'] }, `
Aufrechtes Rudern|Upright Row|bb db ez ca kb ba sm||upright rows;rudern aufrecht`],
[{ id: 'cuff', de: 'Rotatorenmanschette', r: 'shoulders', pat: 'rotation', p: 'rear_delts', s: '', sub: 'cuff', an: 'rotator_cuff deltoid_posterior', d: 1, f: .15, iso: 1, uni: 1,
  i: ['Beuge den Ellbogen im rechten Winkel und halte den Oberarm ruhig.', 'Drehe den Unterarm kontrolliert um die Achse des Oberarms und kehre langsam zurück.', 'Wähle ein sehr leichtes Gewicht, die Bewegung bleibt klein und sauber.'] }, `
Aussenrotation im Stehen|Standing External Rotation|ca* ba*||external rotation;schulter aussenrotation
Aussenrotation sitzend|Seated External Rotation|d1||seated db external rotation|Stütze den Ellbogen auf dem Knie ab.
Aussenrotation in Seitlage|Side-Lying External Rotation|d1*||
Aussenrotation bei 90 Grad|90/90 External Rotation|ca d1 ba|d2||Der Oberarm ist seitlich auf Schulterhöhe.
Innenrotation im Stehen|Standing Internal Rotation|ca ba|p: an:rotator_cuff|internal rotation
Cuban Press|Cuban Press|db! bb|d2 -uni s:side_delts||Hebe die Ellbogen, drehe die Unterarme nach oben und drücke leicht über Kopf.
Wall Slide|Wall Slide|bw*|-uni p:back s:front_delts an:trapezius_lower,serratus_anterior|wandgleiten;scapular wall slide|Unterarme und Rücken bleiben an der Wand, während die Arme nach oben gleiten.`],
// ── Arme ──
[{ id: 'curl', de: 'Bizepscurl', r: 'arms', pat: 'vertical_pull', p: 'biceps', s: '', sub: 'curl', an: 'biceps forearms', d: 1, f: .35, iso: 1,
  i: ['Halte die Oberarme ruhig neben dem Körper. An Stange und Kabel zeigen die Handflächen nach vorne, Kurzhanteln darfst du beim Heben aus der neutralen Haltung eindrehen.', 'Beuge die Ellbogen, bis die Unterarme fast senkrecht stehen, und senke langsam bis zur Streckung.', 'Die Ellbogen bleiben an ihrem Platz, der Oberkörper schwingt nicht mit.'] }, `
Bizepscurl|Biceps Curl|bb* db* ez* ca* kb k2 ba ma||db bicep curl;kettlebell bicep curl;bicep curl;curls;bizeps curls
Alternierender Bizepscurl|Alternating Biceps Curl|db*|uni|
Bizepscurl sitzend|Seated Biceps Curl|db|+bench|
Einarmiger Bizepscurl|Single-Arm Biceps Curl|d1 ca kb|uni|
Curl auf der Schrägbank|Incline Biceps Curl|db* ca|+bench d2|db incline bicep curl;incline curl;schrägbankcurl|Die Oberarme hängen hinter dem Körper, das dehnt den Bizeps stärker.
Bayesian Curl|Bayesian Curl|ca*!|uni d2|behind the body cable curl|Du stehst mit dem Rücken zum Kabel, der Oberarm liegt hinter dem Körper.
Curl mit breitem Griff|Wide-Grip Curl|bb ez||
Curl mit engem Griff|Close-Grip Curl|bb ez||
Curl mit angelegtem Rücken|Strict Curl|bb ez db|d2||Rücken und Gesäss bleiben an der Wand.
Drag Curl|Drag Curl|bb! db|d2||Führe das Gewicht dicht am Körper hoch, die Ellbogen gehen nach hinten.
21er-Curl|21s Curl|bb ez db|d2|21er;twenty-ones|Je sieben Wiederholungen unten, oben und über den ganzen Weg.
Curl am hohen Kabel|High Cable Curl|ca!||overhead cable curl;crucifix curl|Die Arme sind seitlich auf Schulterhöhe ausgestreckt.
Zottman-Curl|Zottman Curl|db!|d2|zottman|Hebe mit Handflächen nach oben, drehe oben und senke mit Handflächen nach unten.
Curl im Schlingentrainer|Suspension Curl|tr!|d2 bwt|trx curl|Die Ellbogen bleiben hoch, je tiefer du stehst, desto schwerer.
Waiter Curl|Waiter Curl|d1!|||Halte eine Hantel mit beiden Händen flach unter der oberen Scheibe.`],
[{ id: 'curl-supported', de: 'Aufgelegter Curl', r: 'arms', pat: 'vertical_pull', p: 'biceps', s: '', sub: 'curl', an: 'biceps', d: 1, f: .3, iso: 1,
  i: ['Lege die Oberarme vollständig auf, damit sie nicht mitarbeiten können.', 'Beuge die Ellbogen kontrolliert und senke das Gewicht langsam bis kurz vor die Streckung.', 'Der Oberarm bleibt über den ganzen Weg aufgelegt.'] }, `
Preacher Curl|Preacher Curl|ez* bb db ma* ca|+preacher|scottcurl;larry scott curl;curl am scottpult
Einarmiger Preacher Curl|Single-Arm Preacher Curl|d1 ca|+preacher uni|
Preacher Curl auf der Schrägbank|Incline Bench Preacher Curl|d1|+bench uni||Der Oberarm liegt auf der Rückseite der hochgestellten Schrägbank.
Spider Curl|Spider Curl|db* ez bb|+bench|spider curls|Du liegst bäuchlings auf der Schrägbank, die Oberarme hängen senkrecht.
Konzentrationscurl|Concentration Curl|d1* ca|+bench uni|db concentration curl;konzentrationscurls|Der Oberarm lehnt innen am Oberschenkel.`],
[{ id: 'curl-hammer', de: 'Hammercurl', r: 'arms', pat: 'vertical_pull', p: 'biceps', s: '', sub: 'curl', an: 'biceps forearms', d: 1, f: .35, iso: 1,
  i: ['Halte die Handflächen zueinander und die Oberarme ruhig neben dem Körper.', 'Beuge die Ellbogen, ohne die Hand zu drehen, und senke langsam.', 'Die Handgelenke bleiben gerade.'] }, `
Hammercurl|Hammer Curl|db* k2 ba||db hammer curl;hammer curls;neutral grip curl
Hammercurl am Seil|Rope Hammer Curl|ca*!||seilcurl
Hammercurl vor dem Körper|Cross-Body Hammer Curl|db|uni|pinwheel curl|Führe die Hantel Richtung gegenüberliegende Schulter.
Hammercurl auf der Schrägbank|Incline Hammer Curl|db|+bench d2|
Hammercurl sitzend|Seated Hammer Curl|db|+bench|
Hammercurl am Scottpult|Preacher Hammer Curl|d1|+preacher uni|`],
[{ id: 'curl-reverse', de: 'Reverse Curl', r: 'arms', pat: 'vertical_pull', p: 'biceps', s: '', sub: 'curl', an: 'forearms biceps', d: 1, f: .3, iso: 1,
  i: ['Greife das Gewicht mit den Handflächen nach unten, die Oberarme bleiben ruhig.', 'Beuge die Ellbogen mit geraden Handgelenken und senke langsam.', 'Nimm deutlich weniger Gewicht als beim normalen Curl.'] }, `
Reverse Curl|Reverse Curl|bb ez* db ca ba||obergriff curl;reverse curls
Reverse Preacher Curl|Reverse Preacher Curl|ez|+preacher|`],
[{ id: 'press-close', de: 'Enges Bankdrücken', r: 'arms', pat: 'horizontal_push', p: 'triceps', s: 'chest front_delts', sub: 'triceps', an: 'triceps pectoralis_major deltoid_anterior', d: 2, f: .65, need: 'bench',
  i: ['Lege dich flach auf die Bank und greife das Gewicht etwa schulterbreit.', 'Senke zur unteren Brust, die Ellbogen bleiben nahe am Körper, und drücke hoch.', 'Ein noch engerer Griff belastet nur die Handgelenke stärker.'] }, `
Enges Bankdrücken|Close-Grip Bench Press|bb* db* sm ez||db close grip tricep press;close grip press;trizepsdrücken enge bank
JM Press|JM Press|bb! sm|d3 f.55||Mischung aus engem Drücken und Stirndrücken: senke Richtung Hals und beuge die Ellbogen weit.
Tate Press|Tate Press|db!|s: f.4 iso||Die Ellbogen zeigen nach aussen, die Hanteln senken sich zur Brustmitte.`],
[{ id: 'triceps-lying', de: 'Stirndrücken', r: 'arms', pat: 'vertical_push', p: 'triceps', s: '', sub: 'triceps', an: 'triceps', d: 2, f: .4, iso: 1,
  i: ['Lege dich hin und halte das Gewicht mit gestreckten Armen über den Schultern.', 'Beuge nur die Ellbogen, senke das Gewicht Richtung Stirn oder knapp dahinter und strecke wieder.', 'Die Oberarme bleiben ruhig, die Ellbogen gehen nicht auseinander.'] }, `
Stirndrücken|Skull Crusher|ez* bb db* ca|+bench|skullcrusher;lying triceps extension;trizepsstrecken liegend;french press liegend
Einarmiges Stirndrücken|Single-Arm Skull Crusher|d1|+bench uni|db single arm skullcrusher
Stirndrücken am Boden|Floor Skull Crusher|db ez kb||
Stirndrücken auf der Schrägbank|Incline Skull Crusher|ez db|+bench|
Trizepsüberzug|Triceps Pullover|d1 ez|+bench s:back f.45|db triceps pullover;pullover extension|Verbinde das Senken hinter den Kopf mit der Streckung im Ellbogen.
Stirndrücken im Schlingentrainer|Suspension Triceps Extension|tr!|bwt s:core|trx triceps extension
Stirndrücken mit Körpergewicht|Bodyweight Triceps Extension|bw|+low_bar s:core d3 f.5|`],
[{ id: 'triceps-overhead', de: 'Trizepsstrecken über Kopf', r: 'arms', pat: 'vertical_push', p: 'triceps', s: '', sub: 'triceps', an: 'triceps', d: 1, f: .35, iso: 1,
  i: ['Halte die Oberarme nahe am Kopf, die Ellbogen zeigen nach oben.', 'Senke das Gewicht hinter den Kopf, bis du eine Dehnung spürst, und strecke die Arme.', 'Spanne den Bauch an, damit der Rücken nicht ins Hohlkreuz geht.'] }, `
Trizepsstrecken über Kopf|Overhead Triceps Extension|d1* ez* ca* kb ba||db tricep overhead extension;french press;overhead extension
Einarmiges Trizepsstrecken über Kopf|Single-Arm Overhead Triceps Extension|d1* ca ba|uni|db single side overhead press;one arm overhead extension
Trizepsstrecken über Kopf sitzend|Seated Overhead Triceps Extension|d1 ez|+bench|`],
[{ id: 'triceps-down', de: 'Trizepsdrücken', r: 'arms', pat: 'vertical_push', p: 'triceps', s: '', sub: 'triceps', an: 'triceps', d: 1, f: .3, iso: 1,
  i: ['Stelle dich aufrecht vor die hohe Verankerung, die Ellbogen liegen am Körper an.', 'Strecke die Arme nach unten, halte kurz und lass den Griff langsam zurück.', 'Nur die Unterarme bewegen sich.'] }, `
Trizepsdrücken|Triceps Pushdown|ca* ba*||tricep pushdown;trizeps am kabel;pushdowns
Trizepsdrücken am Seil|Rope Triceps Pushdown|ca*!||rope pushdown|Ziehe das Seil unten leicht auseinander.
Trizepsdrücken im Untergriff|Reverse-Grip Triceps Pushdown|ca!||
Einarmiges Trizepsdrücken|Single-Arm Triceps Pushdown|ca ba|uni|
Trizepsmaschine|Machine Triceps Extension|ma!||trizepsstrecken maschine`],
[{ id: 'triceps-kickback', de: 'Trizeps-Kickback', r: 'arms', pat: 'vertical_push', p: 'triceps', s: '', sub: 'triceps', an: 'triceps', d: 1, f: .25, iso: 1,
  i: ['Neige den Oberkörper nach vorne und halte den Oberarm parallel zum Boden.', 'Strecke den Ellbogen nach hinten, halte kurz und beuge langsam.', 'Der Oberarm bleibt am Körper und bewegt sich nicht.'] }, `
Trizeps-Kickback|Triceps Kickback|d1* ca ba|uni|db tricep kickback;kickbacks
Beidarmiger Trizeps-Kickback|Double-Arm Triceps Kickback|db||`],
[{ id: 'wrist', de: 'Unterarme', r: 'arms', pat: 'isometrie', p: '', s: '', sub: 'forearm', an: 'forearms', d: 1, f: .2, iso: 1, reps: 1,
  i: ['Lege die Unterarme auf Bank oder Oberschenkel, die Hände ragen darüber hinaus.', 'Bewege nur das Handgelenk über den vollen Weg und senke langsam.', 'Wähle ein leichtes Gewicht und steigere vorsichtig.'] }, `
Handgelenkcurl|Wrist Curl|bb db* ca||unterarmcurl;wrist curls|Die Handflächen zeigen nach oben.
Umgekehrter Handgelenkcurl|Reverse Wrist Curl|bb db* ca||reverse wrist curls|Die Handflächen zeigen nach unten.
Handgelenkcurl hinter dem Körper|Behind-the-Back Wrist Curl|bb||
Wrist Roller|Wrist Roller|pl!|||Wickle das Seil mit dem Gewicht mit gestreckten Armen auf und wieder ab.
Unterarmdrehen|Forearm Pronation and Supination|d1|uni||Drehe die einseitig gefasste Hantel langsam nach innen und aussen.`],
[{ id: 'grip', de: 'Griffkraft', r: 'arms', pat: 'isometrie', p: '', s: '', sub: 'grip', an: 'forearms', d: 1, f: .2, iso: 1, time: 1,
  i: ['Greife das Gewicht fest und stehe aufrecht.', 'Halte die Spannung über die ganze Zeit und atme ruhig weiter.', 'Setze das Gewicht ab, bevor es aus der Hand rutscht.'] }, `
Scheiben halten|Plate Pinch Hold|pl!||plate pinch|Klemme die Scheiben zwischen Daumen und Finger.
Halten im Stand|Static Hold|bb db||barbell hold;kurzhantel halten
Handtuchgriff halten|Towel Grip Hold|kb|+towel|
Griffkrafttrainer|Hand Gripper|bw|+gripper reps|fingerhantel;handtrainer|Schliesse den Griff ganz und öffne ihn langsam.`],
];
