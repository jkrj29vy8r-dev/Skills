/* Povești absurde #1: Epidemia de dans (Strasbourg, 1518). Format v2 (~40 s).
   Fapte: în iulie 1518, o femeie (Frau Troffea) a început să danseze pe stradă și a continuat zile întregi;
   în săptămânile următoare li s-au alăturat zeci de oameni (estimările: între 50 și 400). Medicii au pus-o pe seama
   „sângelui încins”, iar autoritățile au încurajat dansul: au deschis săli, au construit o scenă și au plătit
   muzicanți. Unii au murit de epuizare. Cei afectați au fost duși la altarul Sfântului Vitus; totul s-a stins în
   septembrie. Istoricul John Waller o explică prin isterie colectivă, pe fondul foametei și al bolilor. */
(function () {
  const TALLY = { x: 830, y: 1300, s: 1, hud: 1, title: 'STRASBOURG, 1518', labels: ['ZIUA', 'DANSATORI'], army: 1, emu: 1, in: 'slideR' };
  const TOWN = s => { s.add('tw', 'town', { x: 540, y: 960, s: .95, z: -5, in: 'fade', sfx: 0 }); s.dim('tw', .45); };
  registerEpisode('⚡ Epidemia de dans', {
    title: 'Epidemia de dans', serie: ['POVEȘTI ABSURDE', '#1'], fmt: 'v2',
    music: 'medieval', musicLevel: .3, animIntro: true, tail: 2.8, rate: 1.08,
    hook: [['AU DANSAT', YEL, 190, -.04], ['PÂNĂ AU', '#fff', 150, .02], ['MURIT?!', RED, 200, -.03]],
    cta: 'Ce melodie te-ar face pe tine să dansezi 3 zile?',
    beats: [
      B('socata', 'În *1518*, o femeie a început să danseze | pe stradă… | și *nu s-a mai oprit*.', s => {
        TOWN(s); s.add('tr', 'person', { kind: 'troffea', x: 540, y: 1000, s: 1.05, dance: 1, in: 'drop', delay: .2 });
      }),
      B('banuitoare zoom', 'Zile întregi. | *Fără muzică*.', s => {
        s.add('q', 'q', { x: 830, y: 520, size: 150, delay: .3 });
        s.add('hud', 'score', { ...TALLY, delay: .6 }); s.set('hud', { army: 4 });
      }),
      B('socata', 'Peste câteva zile, | dansau *zeci* de oameni.', s => {
        s.clear('tw'); s.add('dn', 'dancers', { x: 540, y: 1000, n: 6, w: 820, h: 120, seed: 3 });
        s.set('hud', { army: 9, emu: 34 }); s.punch(1);
      }),
      B('mirata', 'Până la final? | Unele cronici spun: | *400*.', s => {
        s.clear('tw'); s.add('dn', 'dancers', { x: 540, y: 1000, n: 10, w: 900, h: 220, seed: 7 });
        s.add('n', 'counter', { x: 540, y: 380, from: 34, to: 400, d: 1.4, wait: 1.0, size: 150, label: 'DANSATORI' });
        s.set('hud', { army: 40, emu: 400 }); s.fx('riser', .2); s.fx('impact', 1.5);
      }),
      B('explica', 'Medicii au decis: | e de la *sângele încins*.', s => {
        s.clear('tw'); s.add('dr', 'person', { kind: 'doctor', x: 380, y: 1000, s: 1.05, pose: 'point', mood: 'smug', talk: true, in: 'slideL' });
        s.add('b', 'bubble', { x: 760, y: 470, text: 'SÂNGE ÎNCINS!', tail: [-.5, 1], delay: 1.0 });
      }),
      B('rade', 'Și tratamentul? | *Și mai mult dans!*', s => {
        s.clear('tw'); s.add('pt', 'party', { x: 540, y: 760, z: -2 }); s.add('st', 'stage', { x: 540, y: 1060 });
        s.add('dn', 'dancers', { x: 540, y: 1000, n: 7, w: 800, h: 60, seed: 11 });
        s.fx('scratch'); s.fx('tada', .9);
      }),
      B('vesela', 'Orașul a construit o *scenă* | și a plătit *muzicanți*.', s => {
        s.add('m1', 'emoji', { x: 200, y: 600, e: '🥁', size: 160, in: 'pop', delay: .4 }); s.add('m2', 'emoji', { x: 880, y: 600, e: '🎺', size: 160, in: 'pop', delay: .8 });
        s.add('t', 'tag', { x: 540, y: 380, text: 'PARTY OFICIAL', style: 'galben', size: 60, r: -.05, in: 'stamp', delay: 1.4 });
      }),
      B('suparata', 'Doar că unii au dansat | până au căzut. | Unii au murit de *epuizare*.', s => {
        s.clear('tw'); s.night(.8, .5); s.add('dn', 'dancers', { x: 540, y: 1000, n: 4, w: 700, h: 60, seed: 5 }); s.dim('dn', .5);
        s.heart(3, .4, .75); s.add('t', 'tag', { x: 540, y: 400, text: 'EPUIZARE', style: 'negru', size: 70, in: 'fade', delay: .8 });
      }),
      B('umeri', 'I-au dus la un altar | al *Sfântului Vitus*. | Și dansul s-a stins.', s => {
        s.clear('tw'); s.day(.5); s.add('c', 'emoji', { x: 540, y: 700, e: '⛪', size: 300, in: 'drop' }); s.fx('chime', .8);
        s.set('hud', { army: 60 });
      }),
      B('explica', 'Istoricii cred | că a fost o *isterie colectivă*: | foamete, boli și frică.', s => {
        s.clear('tw'); s.add('a', 'emoji', { x: 280, y: 680, e: '🌾', size: 170, in: 'pop' }); s.add('b', 'emoji', { x: 540, y: 620, e: '🤒', size: 170, in: 'pop', delay: .5 }); s.add('c', 'emoji', { x: 800, y: 680, e: '😱', size: 170, in: 'pop', delay: 1.0 });
        s.add('t', 'tag', { x: 540, y: 380, text: 'ISTERIE COLECTIVĂ', style: 'rosu', size: 58, r: -.04, in: 'stamp', delay: 1.4 });
      }),
      B('rade tada', 'Și eu care credeam | că nunțile noastre | țin *prea mult*.', s => {
        s.clear(); s.out('hud'); s.add('pt', 'party', { x: 540, y: 760, z: -2 });
        s.add('dn', 'dancers', { x: 540, y: 1000, n: 6, w: 820, h: 100, seed: 21 });
        s.add('t', 'tag', { x: 540, y: 380, text: 'NUNTĂ LA ROMÂNI: 3 ZILE', style: 'galben', size: 50, r: -.04, in: 'stamp', delay: 1.6 });
      }),
    ],
  });
})();
