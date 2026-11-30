/* Mituri românești #2: „Primul avion cu reacție din lume l-a făcut Coandă, în 1910?”
   Fapte verificate:
   - Avionul Coandă-1910 a existat: expus la al 2-lea Salon al aeronauticii de la Paris, octombrie 1910;
     singurul exponat fără elice.
   - Propulsie: un motor cu piston (Clerget, 50 CP) învârtea un ventilator în carenă („turbo-propulseur”);
     sursele din epocă nu descriu ardere de combustibil (Gibbs-Smith: „ducted fan”, aer simplu).
   - Zborul din decembrie 1910 (Issy-les-Moulineaux, prăbușire și incendiu) apare doar în relatările lui Coandă
     din anii '50; istoricii (Gibbs-Smith; Winter, 1980; Winter & van der Linden, 2003) nu au găsit dovezi din epocă.
   - Primul zbor cu motor turboreactor: Heinkel He 178, 27 august 1939 (pilot Erich Warsitz).
   - „Efectul Coandă” (un jet de fluid urmează o suprafață curbă) poartă, pe drept, numele lui.
   Teaser: Traian Vuia (1906) – episodul următor. */
(function () {
  const MIT = { x: 790, y: 1330, s: .98, hud: 1, title: 'VERIFICĂM MITUL', items: ['Avionul a existat', 'Ardea combustibil', 'A zburat', 'Dovezi din 1910'], crossText: 'FALS', done: 0, in: 'slideR' };
  Object.assign(E, {
    sky(e, a, t) {
      const g = ctx.createLinearGradient(0, -1100, 0, 1100); g.addColorStop(0, '#2A7BD8'); g.addColorStop(1, '#9fd3f5');
      ctx.fillStyle = g; ctx.fillRect(-900, -1300, 1800, 2700);
      for (let i = 0; i < 6; i++) { const x = ((i * 420 - t * (70 + i * 12)) % 1800 + 1800) % 1800 - 900, y = -700 + i * 180; ctx.fillStyle = 'rgba(255,255,255,.9)'; for (const [dx, dy, r] of [[0, 0, 70], [70, 10, 55], [-70, 12, 50], [30, -35, 50]]) { circ(x + dx, y + dy, r); ctx.fill(); } }
    },
  });
  const SKY = (s, extra) => s.add('sk', 'sky', { x: 540, y: 600, z: -6, in: 'none', sfx: 0, ...(extra || {}) });

  registerEpisode('⚡ Coandă și primul avion cu reacție', {
    title: 'Coanda primul avion cu reactie', serie: ['MITURI ROMÂNEȘTI', '#2'],
    fmt: 'v2', karaoke: true, loop: true, cleanStart: true, hookFrame0: true, animIntro: true, tail: .8, maxGap: .45,
    hook: [['1910', YEL, 190, -.04], ['PRIMUL AVION', '#fff', 118, .02], ['CU REACȚIE?', '#fff', 118, -.02]], hookY: 180, hookDur: 2.6,
    music: 'story', musicLevel: .3, musicPlan: [{ line: 0, mood: 'light' }, { line: 9, mood: 'tension' }, { line: 12, mood: 'bright' }],
    silence: { line: 11, word: 4, before: 1.3 },
    beats: [
      // 0–4 s: cârligul (cadrul 0 are deja avionul în zbor și ștampila ADEVĂRAT SAU FALS?)
      B('socata', 'Primul avion cu reacție din lume… l-a făcut un *român*. În *1910*!', s => {
        SKY(s); s.add('pl', 'coandaplane', { x: 600, y: 640, s: 1.15, fly: 1, in: 'none' });
        s.add('ms', 'mythstamp', { x: 560, y: 830, s: .85, in: 'none' });
        s.fx('jetwhoosh'); s.fx('stampbig', s.w(9, 2.2));
      }),
      // 4–9 s: al doilea cârlig
      B('socata', 'Cu *29 de ani* înaintea nemților!', s => {
        s.out('ms'); s.move('pl', { x: 380, y: 560, s: .9 });
        s.add('je', 'jet39', { x: 820, y: 820, s: .55, label: 'GERMANIA, 1939', in: 'slideR' });
        s.add('n', 'counter', { x: 540, y: 300, from: 0, to: 29, d: .8, wait: s.w(1, .3), suffix: ' DE ANI', size: 120, plain: 1 }); s.fx('blip', s.w(2, .6));
      }),
      // tanti Geta în scenă, fără să oprească povestea
      B('banuitoare', 'Sunt *Tanti Geta*… și azi verificăm *mitul*.', s => {
        s.clear('sk'); s.add('pl', 'coandaplane', { x: 540, y: 620, s: 1, fly: 1, in: 'none' }); s.dim('pl', .3);
        s.add('hud', 'checklist', { ...MIT, delay: s.w(5, 2) });
      }),
      // 9–22 s: actul 1
      B('explica', '*Henri Coandă*, băiat din București, își arată avionul la *Paris*.', s => {
        s.clear(); s.add('tw', 'eiffel', { x: 820, y: 960, s: .68, in: 'grow', delay: s.w(8, 2.4) });
        s.add('hc', 'person', { kind: 'coanda', x: 330, y: 980, s: 1.1, pose: 'wave', mood: 'smug', in: 'slideL' });
        s.add('t', 'tag', { x: 540, y: 300, text: 'BUCUREȘTI → PARIS', style: 'albastru', size: 56, r: -.03, in: 'stamp', delay: s.w(8, 2.4) });
      }),
      B('explica', 'La *salonul aviației*.', s => {
        s.clear(); s.add('sa', 'salon', { x: 540, y: 900, z: -5, banner: 'SALONUL AVIAȚIEI • PARIS 1910', in: 'fade', sfx: 0 });
        s.add('pl', 'coandaplane', { x: 560, y: 860, s: 1.05, spin: 2, in: 'grow', delay: .2 });
        s.set('hud', { done: 1 }); s.fx('ding', s.w(1, .6));
      }),
      B('mirata zoom', 'Singurul avion din salon… *fără elice*!', s => {
        s.move('pl', { x: 300, y: 900, s: 1.6 }, .5);
        s.add('ci', 'circle', { x: 720, y: 820, s: 1, delay: s.w(4, 1.4) });
        s.add('t', 'tag', { x: 560, y: 330, text: 'FĂRĂ ELICE', style: 'rosu', size: 70, r: .05, in: 'stamp', delay: s.w(4, 1.4) });
      }),
      B('banuitoare', 'În față: o *turbină*. Și acum vine partea bună…', s => {
        s.clear('sa'); s.add('tb', 'turbine', { x: 540, y: 640, s: 1, in: 'grow', delay: s.w(3, .8) }); s.fx('jetwhoosh', s.w(3, .8));
        s.add('t', 'tag', { x: 540, y: 290, text: 'PARTEA BUNĂ…', style: 'galben', size: 60, r: -.05, in: 'stamp', delay: s.w(6, 1.8) }); s.fx('riser', s.w(4, 1.5));
      }),
      // 22–38 s: actul 2
      B('explica', 'Turbina nu ardea nimic. Un motor învârtea un *ventilator*.', s => {
        s.clear('sa'); s.dim('sa', .6); s.add('tb', 'turbine', { x: 540, y: 560, s: .85, motor: 1, air: 1, in: 'none' });
        s.add('t', 'tag', { x: 540, y: 250, text: 'FĂRĂ COMBUSTIBIL', style: 'negru', size: 54, r: -.03, in: 'stamp', delay: s.w(3, 1) });
        s.set('hud', { cross: [1] });
      }),
      B('rade', 'Practic… un *uscător de păr* cu aripi.', s => {
        s.clear(); s.add('hd', 'hairdryer', { x: 470, y: 640, s: 1.05, in: 'drop', delay: s.w(1, .7) });
        s.add('w1', 'coandaplane', { x: 540, y: 380, s: .45, fly: 1, in: 'pop', delay: s.w(4, 1.4) }); s.fx('badumts', s.w(5, 2));
      }),
      B('socata', 'Și a zburat? Coandă zicea că da… și că *a luat foc*.', s => {
        s.clear(); SKY(s, { in: 'fade' }); s.add('pl', 'coandaplane', { x: 480, y: 560, s: 1, fly: 1, in: 'slideL' });
        const tc = s.w(6, 2.2), tf = s.w(9, 3);
        s.add('q', 'q', { x: 860, y: 300, size: 130, delay: .3 });
        SCENE.timers.push({ at: SCENE.t + tc, fn: () => sc.set('pl', { fly: 0, crash: 1, _c: SCENE.now }) });
        s.fx('bighit', tf); s.add('fl', 'flames', { x: 640, y: 900, s: 1.1, delay: tf, in: 'grow' });
      }),
      B('banuitoare', 'Doar că a povestit asta… după *40 de ani*.', s => {
        s.clear(); s.add('n', 'counter', { x: 540, y: 420, from: 1910, to: 1950, d: 1.2, wait: s.w(5, 1.6), size: 170, plain: 1 }); s.fx('tic', s.w(5, 1.6));
        s.add('t', 'tag', { x: 540, y: 640, text: 'ABIA PRIN ANII ’50', style: 'galben', size: 58, r: .04, in: 'stamp', delay: s.w(8, 2.8) });
      }),
      // 38–46 s: culminația (tăcere + bătăi de inimă, apoi lovitura)
      B('suparata', 'Iar ziarele de atunci? *Niciun rând*.', s => {
        s.clear(); s.add('pp', 'papers', { x: 540, y: 620, s: 1, in: 'drop' }); s.fx('paper', .1);
        const h = s.w(4, 2.2); s.heart(2, Math.max(.2, h - 1.25), .55);
        s.fx('bighit', h); s.add('z', 'tag', { x: 540, y: 300, text: '0 RÂNDURI', style: 'rosu', size: 84, r: -.06, in: 'stamp', delay: h });
        SCENE.timers.push({ at: SCENE.t + h, fn: () => sc.set('hud', { cross: [1, 2, 3] }) });
      }),
      // 46–53 s: verdictul
      B('socata', 'Verdictul: *FALS*. Primul a zburat abia în *’39*, la nemți.', s => {
        s.clear(); s.add('vd', 'verdict', { x: 540, y: 420, s: 1, text: 'FALS', delay: s.w(1, .9) }); s.fx('stampbig', s.w(1, .9));
        s.add('je', 'jet39', { x: 540, y: 860, s: .9, label: 'HEINKEL HE 178 • 1939', in: 'slideR', delay: s.w(6, 2.4) }); s.fx('jetwhoosh', s.w(6, 2.4));
      }),
      // 53–56 s: sucul + întrebarea
      B('vesela', 'Dar *efectul Coandă*? Ăla chiar e al lui.', s => {
        s.clear(); s.out('hud'); s.add('cf', 'coandafx', { x: 540, y: 620, s: .9, label: 'EFECTUL COANDĂ', in: 'grow' });
        s.add('ok', 'verdict', { x: 790, y: 300, s: .5, text: 'ADEVĂRAT', good: 1, size: 110, delay: s.w(3, 1.2) }); s.fx('stampbig', s.w(3, 1.2));
      }),
      B('explica', 'Voi l-ați fi crezut? Scrieți *DA* sau *NU*.', s => {
        s.clear(); s.add('da', 'tag', { x: 360, y: 520, text: 'DA', style: 'verde', size: 130, r: -.06, in: 'stamp', delay: s.w(5, 1.5) });
        s.add('nu', 'tag', { x: 720, y: 560, text: 'NU', style: 'rosu', size: 130, r: .06, in: 'stamp', delay: s.w(7, 1.9) });
        s.add('c', 'emoji', { x: 540, y: 300, e: '💬', size: 150, in: 'pop', delay: .3 });
      }),
      // 56–58 s: teaserul pentru episodul următor
      B('banuitoare', 'Mâine: *Traian Vuia*. A zburat el primul?', s => {
        s.clear(); SKY(s, { in: 'fade' }); s.add('tv', 'person', { kind: 'vuia', x: 380, y: 980, s: 1.05, pose: 'point', mood: 'smug', in: 'slideL' });
        s.add('q', 'q', { x: 800, y: 520, size: 170, delay: s.w(5, 1.4) });
        s.add('t', 'tag', { x: 540, y: 300, text: 'MÂINE: TRAIAN VUIA', style: 'galben', size: 58, r: -.04, in: 'stamp', delay: .3 });
      }),
      // 58–60 s: replica finală, care se leagă de primul cadru (buclă)
      B('sopteste', 'Deci, data viitoare când auzi că…', s => {
        s.clear('sk'); s.add('pl', 'coandaplane', { x: 600, y: 640, s: 1.15, fly: 1, in: 'slideR' });
        s.add('ms', 'mythstamp', { x: 560, y: 830, s: .85, delay: .5 });
      }),
    ],
  });
})();
