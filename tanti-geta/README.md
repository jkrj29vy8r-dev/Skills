# Tanti Geta: Bârfa științifică

Tanti Geta e vecina de la etajul 3, cu halat înflorat, bigudiuri, ochelari roșii, papuci pufoși și cafeaua în mână. Povestește istorie, fapte ciudate și comparații din natură, în cadre rapide, ca în seria *Weird History* a lui Gus.

Totul e făcut în cod (HTML, Canvas și Web Audio): personajul, obiectele animate, efectele, sunetele și muzica. Nu folosește imagini sau servicii externe.

| Fișier | Ce e |
|---|---|
| `index.html` | **Studioul principal, în stilul Gus:** fundal crem, obiect animat în centru, subtitrări scurte cu cuvântul-cheie galben, Tanti Geta jos în stânga, ștampile și etichete |
| `geam.html` | Stilul vechi, cu Tanti Geta la geamul blocului |
| `STRATEGIE.md` | Biblia personajului, hook-uri, strategia pentru TikTok și YouTube Shorts |

## Cum faci un clip

1. Deschide `index.html` în Chrome, pe calculator.
2. Alege un episod gata scris sau scrie-ți scriptul.
3. Alege de unde vine vocea:
   - **Fișierul meu audio** (recomandat): înregistrezi tot episodul cu vocea ta, de exemplu cu reportofonul de pe telefon, și îl încarci. Studioul găsește singur porțiunile în care vorbești și potrivește subtitrările pe ele.
   - **Microfon live:** citești din prompterul de sub butoane. Subtitrările merg înainte cât timp vorbești și te așteaptă când faci pauză. Cu Space sau atingând imaginea sari la următoarea. Pune-ți căști.
   - **Automat, fără voce:** pentru probă, sau dacă pui vocea după, în CapCut.
4. Apasă **⏺ Înregistrează**. După numărătoarea inversă iese clipul 1080×1920, cu efectele în el.

Ține tabul deschis cât înregistrezi.

## Clip complet din cod (cu voce, fără să înregistrezi nimic)

`render/render.js` face tot clipul singur:
- **vocea lui Tanti Geta.** Implicit e **Microsoft „Alina”** (`ro-RO-AlinaNeural`, prin `edge-tts`): o voce feminină naturală, cu ritm și ton ajustate pe fiecare expresie. Subtitrările se aliniază pe momentul exact în care e rostit fiecare cuvânt. Textul scriptului e trimis serviciului de voce Microsoft (`speech.platform.bing.com`). Alternative: `--voice=piper` (voce neuronală locală, `ro_RO-mihai-medium`, prelucrată spre o voce feminină) și `--voice=mbrola` (complet local, robotică).
- **animațiile**, randate cadru cu cadru la 30 fps: tranziții între obiecte, subtitrări care apar cuvânt cu cuvânt, explozii de raze pe momentele tari, praf la ștampile, mișcare de cameră, lumină, vignetă și granulație de film
- **efectele sonore** (cu reverb și panoramare stânga-dreapta) și **muzica**, care se dă singură mai încet când vorbește ea
- **montajul** în MP4, cu volumul normalizat pentru TikTok și Shorts

```bash
# o singură dată
sudo apt install ffmpeg espeak-ng mbrola mbrola-ro1
npm i -g playwright && npx playwright install chromium
pip install edge-tts                   # vocea Alina (implicită)
pip install "sherpa-onnx<2"            # doar pentru --voice=piper (versiunea 2.x nu mai citește vocile Piper singură)
cd tanti-geta/render && mkdir -p models && cd models
curl -LO https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-ro_RO-mihai-medium.tar.bz2
tar xjf vits-piper-ro_RO-mihai-medium.tar.bz2 && cd ..

node render.js "#6 Războiul porcului ⭐" porc.mp4
node render.js episodul-meu.txt clip.mp4        # sau propriul tău script
```

Opțiuni: `--voice=alina|piper|mbrola`, `--no-music` scoate muzica, `--green` pune fundal verde. Modelul Piper (~60 MB) nu e în repo și trebuie descărcat doar pentru `--voice=piper`. Dacă rulezi în spatele unui proxy, `tts_alina.py` folosește `HTTPS_PROXY` și certificatul din `SSL_CERT_FILE`.

## Episoade-scenă (calitate ca la Gus)

Pentru clipurile cele mai bune, un episod poate fi scris ca **scenă în cod** (`episodes/*.js`). Fiecare replică își construiește scena din elemente desenate special pentru subiect, nu din emoji:

- **personaje:** fermier, muncitor, amiral cu bicorn, Kaiser cu coif cu țepușă, guvernator
- **obiecte:** porc care merge, mănâncă, moare sau devine înger, grădină de cartofi care se golește, hartă cu granițe disputate, steaguri care fâlfâie (SUA, Marea Britanie, Germania, România), corăbii, soldați care mărșăluiesc, tunuri, corturi, calendar care derulează anii, ciocănel de judecător, bule de dialog, bancnote
- **marcaje:** ștampile, cercuri roșii desenate de mână, X-uri, semne de întrebare
- **un widget care rămâne pe ecran** și se bifează pe parcurs, de exemplu lista „ESCALADARE”

Fiecare element intră cu `pop`, `drop`, `slideL`/`slideR` sau `stamp`. Poate deveni fantomă (`dim`), se poate muta (`move`) sau ieși din scenă (`out`), iar sunetele de intrare se pun singure.

```js
B('suparata', 'Și mănâncă | *cartofii*.', s => {
  s.set('pig', { walk: false }); s.set('gar', { left: 2 });
  s.add('cr', 'tag', { x: 600, y: 600, text: 'CRONC!', style: 'galben', in: 'stamp' });
}),
```

Exemplul complet e în `episodes/razboiul-porcului.js`. Se randează cu:

```bash
cd render && node render.js ../episodes/razboiul-porcului.js porc.mp4
```

Ca la Gus, mixul pune vocea în față: fără muzică (o adaugi cu `--music`) și doar efecte scurte.

## Vocea generată o dată (Higgsfield / ElevenLabs), refolosită fără credite

Pentru „Războiul porcului”, vocea lui Tanti Geta e **Elena** (Higgsfield, motor ElevenLabs), generată replică cu replică și salvată în `voice/razboiul-porcului/` (`line-00.mp3` … `line-34.mp3` + `lines.json`). Când există folderul ăsta, `render.js` folosește singur fișierele salvate, fără credite și fără internet.

Pentru un episod nou:
1. `node render/prepare-voice.js episodes/<episod>.js` scrie `voice/<episod>/lines.json` cu replicile (numerele sunt scrise în litere, ca vocea să le citească corect).
2. Se generează câte un fișier pe replică, cu aceeași voce, și se salvează ca `line-XX.mp3` în același folder.
3. `node render/render.js episodes/<episod>.js clip.mp4` randează clipul.

Dacă schimbi o replică în script, randarea te avertizează. Trebuie regenerată doar replica aceea.

**Pronunție mai bună în română:** vocile generate pronunță mai corect când primesc **text lung** decât replici scurte. De aceea, pentru „Războiul porcului”, textul a fost generat în 4 bucăți lungi (`voice/razboiul-porcului/bucati/`), cu fiecare replică pe paragraf separat, apoi tăiat automat pe replici:

```bash
python3 render/split-voice.py voice/<episod>/bucati/bucata-0.mp3 voice/<episod>/lines.json 0 8
```

Scriptul alege pauzele dintre replici, ținând cont că semnele de punctuație din interiorul unei replici (de exemplu „Și porcul? Singura victimă.”) fac și ele pauze. Numele străine se scriu cum se pronunță (Laimăn, San Huan).

**Metoda recomandată acum (episoadele cu emu și cu Napoleon):** toată vocea se generează **dintr-o singură bucată**, ca să rămână aceeași voce de la început până la sfârșit, și **nu se mai taie**. `render/align-voice.py` află unde începe fiecare replică:
1. Citește același text cu vocea Microsoft Alina, care dă momentul exact al fiecărui cuvânt.
2. Aliniază automat cele două înregistrări (DTW pe MFCC).
3. Mută granițele pe vocea Elenei și le lipește de cea mai apropiată pauză.

Pe episodul cu emu a nimerit toate cele 18 granițe verificate manual.

```bash
python3 render/align-voice.py voice/<episod>/lines.json bucati/bucata-0.mp3 --save
node render/render.js episodes/<episod>.js clip.mp4   # folosește înregistrarea continuă + granițele salvate
```

## Cum se scrie scriptul

```
# Cuza, ales de două ori
!serie BÂRFA ȘTIINȚIFICĂ | #1
@harta MOLDOVA | 1859
[explică] În *1859*, | Moldova își alege domn.
+stamp galben ALES!
[veselă] Pe *Alexandru Ioan Cuza*.
@unire MOLDOVA | ȚARA ROMÂNEASCĂ | UN SINGUR DOMN
[râde badumts] Un domn. | Două țări. | *Zero întrebări*.
@urmeaza 🐦 EMU | 🪖 ARMATA
+eticheta galben FOLLOW
[bănuitoare] Data viitoare: | cum a pierdut o armată | cu niște *păsări*.
```

| Ce scrii | Ce face |
|---|---|
| `# Titlu` | Numele fișierului video |
| `!serie TEXT \| #1` | Eticheta roz din colț și numărul episodului |
| `@obiect argumente` | Schimbă obiectul din centru (vezi lista de mai jos) |
| `+stamp culoare TEXT` | Ștampilă pe obiect, de la replica următoare |
| `+eticheta culoare TEXT \| SUBTEXT` | Etichetă în dreapta-jos, cât ține replica următoare (ex. `FOLLOW`, `FALS.`) |
| `[expresie efecte] Text` | Replică. `*cuvinte*` ies galbene, `\|` taie subtitrarea unde vrei |

**Culori pentru ștampile și etichete:** `galben`, `rosu`, `negru`, `verde`, `albastru`, `roz`, `alb`, `stampila` (contur roșu, ca o ștampilă adevărată).

**Expresii:** `normal`, `mirată`, `bănuitoare`, `veselă`, `supărată`, `explică` (ridică degetul), `șocată` (mâinile la obraji), `râde`, `șoptește` (mâna la gură, zoom), `umeri` (ridică din umeri).

**Efecte:** `zoom`, `shake`, `flash`, `boom`, `whoosh`, `pop`, `ding`, `badumts`, `tobe`, `tada`, `scratch`, `trist`, `boing`, `tic`, `stamp`, `kaching`, `confetti`, `ploaie`.

Subtitrările se taie automat în bucăți de 2–4 cuvinte. Numerele ies automat galbene dacă nu marchezi nimic cu `*`.

### Obiecte

| Obiect | Exemplu | Ce face |
|---|---|---|
| emoji | `@emoji 🐊 🐊` sau `@🐊` | Emoji mari care plutesc |
| ceas | `@ceas 9:00 \| GATA` | Limbile se învârt până la ora dată |
| cronometru | `@cronometru 38:00` | Numără până la timp |
| grafic | `@grafic Pauza mea=60 MIN \| Războiul=38 MIN` | Bare care cresc |
| buletin | `@buletin BULETIN \| NUME: GETA \| FUNCȚIA: VECINĂ` | Card de identitate cu poza ei |
| pergament | `@pergament ULTIMATUM \| rând \| rând \| Semnat: X` | Rândurile apar pe rând |
| factura | `@factura FACTURĂ \| Obuze \| Mai multe \| TOTAL: MULT` | Bon cu total roșu |
| carnet | `@carnet CARNETUL CU BÂRFE \| „text” \| – Geta` | Text care se scrie singur, de mână |
| trofeu | `@trofeu 38 \| MIN \| RECORD` | Trofeu auriu cu sclipiri |
| harta | `@harta ZANZIBAR \| 1896` | Insulă cu nume și an |
| unire | `@unire MOLDOVA \| ȚARA ROMÂNEASCĂ \| ROMÂNIA` | Două bucăți de pământ care se unesc în tricolor |
| text | `@text BUM!` | Explozie de text |
| vs | `@vs 🐊 CROCODIL \| 🐊 ALIGATOR` | Comparație |
| urmeaza | `@urmeaza 🐊 CROCODIL \| 🐊 ALIGATOR` | Ecranul „Data viitoare:” |
| ziar | `@ziar GAZETA BLOCULUI \| TITLU \| subtitlu \| 📰` | Ziar cu titlu |
| mesaj | `@mesaj COSTEL \| text` | Telefon: „scrie…” apoi apare mesajul |
| an | `@an 1897 \| subtitlu` | Calendar care numără până la an |
| porc | `@porc` sau `@porc ÎNGER` | Porc care râmă în grădina cu cartofi, sau înger cu aripi și aureolă |
| corabii | `@corabii 5 \| FLOTA BRITANICĂ` | Corăbii de război care intră pe rând |
| gol | `@gol` | Nimic în centru |

În `@buletin`, dacă titlul începe cu un emoji (`@buletin 👑 ARBITRU | ...`), poza din buletin devine emoji-ul. Altfel e Tanti Geta.

## Profil și banner

În studio, la „Profil și banner”, poți descărca oricând:
- **Poza de profil** 1080×1080, cu Tanti Geta privind pieziș, cu cafeaua în mână. Se decupează bine în cerc pe TikTok, YouTube și Instagram.
- **Bannerul YouTube** 2560×1440. Textul și personajul sunt în zona de 1546×423 din centru, care se vede pe toate dispozitivele.

Variantele gata exportate sunt în `branding/`.

## Episoade gata scrise

0. ⭐ **Războiul porcului** (1859): războiul în care singura victimă a fost un porc. *Episodul recomandat pentru lansare.*

1. **Cuza, ales de două ori** (unirea din 1859)
2. **Războiul cu emu** (Australia, 1932)
3. **Crocodil sau aligator?**
4. **Dracula n-a fost vampir**
5. **Petrache Poenaru și stiloul**

Fiecare se termină cu „Eu sunt Tanti Geta” și „Data viitoare:” cu episodul următor. Așa se leagă într-o serie.

## Idei pentru episoade noi

**Comparații (formatul „X vs Y”)**
- Corb vs. cioară
- Fluture vs. molie
- Foca vs. leul de mare
- Leopard vs. ghepard vs. jaguar
- Ciupercă comestibilă vs. otrăvitoare („nu culegeți singuri, dragă!”)
- Gem vs. dulceață vs. magiun
- Ceață vs. smog

**Istorie, pe românește**
- De unde vine numele „sarmale” (din turcescul *sarma*, „a înfășura”)
- Henri Coandă și avionul Coandă-1910 (și de ce se tot discută dacă a zburat)
- Traian Vuia și zborul din 1906
- Ana Aslan și Gerovitalul
- De ce avem 1 Decembrie ca zi națională
- Povestea Peleșului

**Viață și obiceiuri**
- De ce punem pernă la geam (Tanti Geta e expertă)
- Superstiții de bloc: adevăr sau mit? (pisica neagră, oglinda spartă, „nu fluiera în casă”)
- De ce ne ciupesc bunicile de obraz
- Mituri de bunică verificate („curentul te omoară”, „după masă nu faci baie”)

**Povești și legende**
- Baba Dochia și cojoacele
- Ielele
- Zburătorul
- Legenda mărțișorului

Înainte să filmezi, verifică faptele din fiecare episod nou. Tanti Geta are voie să bârfească, dar nu să mintă.

## Efecte cinematice (din „Castelul lui Dracula”)

În `beats`, pe lângă `s.add/set/move/clear`:

| Apel | Ce face |
|---|---|
| `s.night(v, d)` / `s.day(d)` | cer de noapte cu lună, stele și ceață (v între 0 și 1) |
| `s.lightning(delay)` | fulger desenat + bliț + tunet |
| `s.heart(n, delay, gap)` | bătăi de inimă (sunet + puls roșu pe ecran) |
| `s.fx(nume, delay)` | orice sunet, cu întârziere exactă: `organ`, `howl` (lup), `squeak` (lilieci), `creak` (ușă), `riser`, `impact`, `chime`, plus cele vechi |
| `s.punch(v)` | zoom scurt de impact |

Opțiuni de episod: `night: true` (începe noaptea), `music: 'spooky'` (muzică de groază sub voce, cu ducking), `animIntro: true` (prima scenă se animă, nu apare gata făcută).
Elemente noi: `bran`, `poenari`, `counter`, `book`, `romania` (cu `pins`, `x2`), `bats`, `bat`, `heart` (`casket`), `barrier`, `fridge`, `bloc`, persoane `count`, `vlad`, `stoker`, `queen`, `paznic`. Checklist-ul acceptă `cross: [0, 2]` și `crossText`.

## Formatul scurt „v2” (de la „Epidemia de dans”)

Pentru clipuri de ~40 s, cu ritm de TikTok. În episod: `fmt: 'v2'`, plus:

| Opțiune | Ce face |
|---|---|
| `hook: [[text, culoare, mărime, rotație], …]` | titlu mare pe ecran din primul cadru (~2,4 s) |
| `cta: 'întrebare'` | la final: balon „Scrie în comentarii” + săgeată spre butonul de comentarii |
| `rate: 1.08` | vocea puțin accelerată (fără să schimbe tonul), fără generare nouă |
| `tail: 2.8` | cât rămâne după ultima replică (pentru întrebarea de la final) |
| `music: 'medieval'` | muzici noi: `medieval`, pe lângă `spooky`, `taiko`, `baroc` |

Automat în v2: bară de progres sus, tranziție colorată + whoosh la fiecare replică, lovitură sonoră pe cuvintele-cheie (galbene), impact la început.
Clipurile vechi nu se schimbă (efectele v2 pornesc doar cu `fmt: 'v2'`).
Elemente noi: `dancers`, `town`, `stage`, `party`, persoane `troffea`, `doctor`, `med1–3`, `dance: 1` pe orice persoană.
