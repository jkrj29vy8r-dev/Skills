/* Războaie absurde #3: Hiroo Onoda, soldatul care a luptat 29 de ani după război.
   Fapte: locotenent japonez trimis în decembrie 1944 pe insula Lubang (Filipine), cu ordin să nu se predea.
   Japonia a capitulat în august 1945; fluturașii aruncați peste junglă au fost luați drept propagandă.
   A rămas în junglă cu câțiva soldați (ceilalți s-au predat sau au murit); grupul a ucis zeci de localnici.
   În februarie 1974 l-a găsit Norio Suzuki, un tânăr aventurier japonez (glumea că pleacă să-i caute pe Onoda,
   un urs panda și Yeti). Onoda a cerut ordin de la comandantul lui; maiorul Yoshimi Taniguchi, ajuns între timp
   librar, a zburat pe Lubang și i-a citit ordinul. Onoda s-a predat în martie 1974, în uniformă, cu arma întreținută. */
(function () {
  const GETA_ID = ['BULETIN DE BLOC', 'NUME: TANTI GETA', 'FUNCȚIA: VECINĂ, ETAJ 3', 'SURSA: GEAMUL'];
  const ANI = { x: 830, y: 1300, s: 1, hud: 1, title: 'RĂZBOIUL LUI ONODA', labels: ['ANUL', 'PREDAT?'], army: 1944, emu: 'NU', in: 'slideR' };
  const JG = s => { s.add('jg', 'jungle', { x: 540, y: 700, s: 1, z: -5, in: 'fade', sfx: 0 }); };

  registerEpisode('⭐ Soldatul din junglă (scene)', {
    title: 'Soldatul din junglă',
    serie: ['RĂZBOAIE ABSURDE', '#3'],
    music: 'taiko', musicLevel: .3, animIntro: true,
    beats: [
      // --- HOOK
      B('socata', 'Un soldat a luptat | *29 de ani* | într-un război care se *terminase*.', s => {
        JG(s); s.fx('jungle');
        s.add('on', 'person', { kind: 'onoda', x: 540, y: 1000, s: 1.1, pose: 'hips', mood: 'angry', in: 'drop', delay: .3 }); s.fx('taiko', .35);
        s.add('n', 'counter', { x: 540, y: 330, from: 0, to: 29, d: 1.6, wait: 1.3, suffix: ' DE ANI', size: 110, plain: 1 });
      }),
      B('banuitoare zoom', 'Nimeni nu i-a zis? | I-au zis. | *Nu i-a crezut*.', s => {
        s.clear('jg', 'on'); s.add('lf', 'leaflets', { x: 540, y: 700, n: 10, seed: 2 }); s.fx('paper', .2);
        s.add('t', 'tag', { x: 540, y: 330, text: 'NU CRED!', style: 'rosu', size: 76, r: -.06, in: 'stamp', delay: 2.0 });
      }),
      B('vesela', 'Sunt *Tanti Geta*, | și asta e cea mai mare | *încăpățânare* din istorie.', s => {
        s.clear(); s.add('id', 'prop', { prop: 'buletin', args: GETA_ID });
        s.add('m', 'emoji', { x: 860, y: 330, e: '🐐', size: 150, in: 'pop', delay: 1.8 });
      }),
      // --- context
      B('explica', '*Hiroo Onoda*, | locotenent japonez.', s => {
        s.clear(); s.add('fl', 'flag', { c: 'jp', x: 760, y: 980, s: .8, in: 'grow' });
        s.add('on', 'person', { kind: 'onoda', x: 360, y: 980, s: 1.05, pose: 'stop', mood: 'smug', in: 'slideL' });
        s.add('t', 'tag', { x: 540, y: 330, text: 'LOCOTENENT ONODA', style: 'negru', size: 54, r: -.03, in: 'stamp', delay: 1.0 });
      }),
      B('explica', 'În *1944* e trimis | pe o insulă din *Filipine*: | *Lubang*.', s => {
        s.clear(); s.add('is', 'island', { x: 540, y: 640, s: 1.05, label: 'LUBANG', in: 'grow' }); s.fx('whoosh', .1);
        s.add('fl', 'flag', { c: 'ph', x: 860, y: 1000, s: .55, in: 'grow', delay: 1.2 });
        s.add('hud', 'score', { ...ANI, delay: 1.8 });
      }),
      B('suparata', 'Ordinul: | să nu se predea | *niciodată*.', s => {
        s.clear(); s.add('c', 'prop', { prop: 'pergament', args: ['ORDIN', 'Nu te preda.', 'Niciodată.'] }); s.fx('taiko', .4);
      }),
      B('socata boom', 'În *1945*, Japonia *se predă*. | Războiul | s-a terminat.', s => {
        s.clear(); s.add('z', 'prop', { prop: 'ziar', args: ['ZIARUL LUMII', 'JAPONIA SE PREDĂ', 'Al Doilea Război Mondial s-a terminat', '🕊️'] });
        s.set('hud', { army: 1945 });
      }),
      B('rade', 'Peste junglă | cad *fluturași*: | „Războiul s-a terminat!”', s => {
        s.clear(); JG(s); s.add('lf', 'leaflets', { x: 540, y: 700, n: 18, seed: 5 }); s.fx('paper', .1); s.fx('paper', .9);
        s.add('t', 'tag', { x: 540, y: 330, text: 'S-A TERMINAT!', style: 'galben', size: 62, r: .04, in: 'stamp', delay: 1.6 });
      }),
      B('banuitoare', 'Onoda citește… | și zice: | „E o *capcană*.”', s => {
        s.clear('jg'); s.add('on', 'person', { kind: 'onoda', x: 540, y: 1000, s: 1.1, pose: 'hand', mood: 'angry', talk: true });
        s.add('b', 'bubble', { x: 760, y: 420, text: 'E O CAPCANĂ!', tail: [-.5, 1], delay: 1.6 }); s.fx('scratch', 1.6);
      }),
      B('explica', 'Și rămâne în junglă. | Ani. | Și ani. | Și *ani*.', s => {
        s.clear('jg'); s.add('rn', 'rain', { x: 540, y: 700, z: 3 }); s.night(1, 1); s.dim('jg', .45);
        s.add('n', 'counter', { x: 540, y: 380, from: 1945, to: 1973, d: 3.6, wait: .3, size: 150, plain: 1 }); s.fx('tic', .3); s.fx('tic', 2.3);
        s.add('on', 'person', { kind: 'onoda', x: 540, y: 1000, s: .95, pose: 'rest', mood: 'normal', in: 'fade' });
        s.set('hud', { army: 1973 });
      }),
      // --- partea neagră (fără glume)
      B('suparata', 'Partea neagră: | în acești ani, | oamenii lui au ucis | *zeci de localnici*.', s => {
        s.clear('jg'); s.night(1, .6); s.dim('jg', .7);
        s.add('t', 'tag', { x: 540, y: 420, text: 'PARTEA NEAGRĂ', style: 'negru', size: 64, in: 'fade' });
        s.add('t2', 'text', { x: 540, y: 600, text: 'VICTIME: ZECI DE LOCALNICI', size: 54, delay: 1.8 });
      }),
      // --- găsit
      B('mirata', 'În *1974*, îl găsește | un tânăr japonez, plecat să caute: | pe Onoda, un *urs panda* | și pe *Yeti*.', s => {
        s.clear(); s.day(.6); s.set('hud', { army: 1974 });
        s.add('sz', 'person', { kind: 'suzuki', x: 230, y: 1000, s: .9, pose: 'point', mood: 'smug', talk: true, in: 'slideL' });
        s.add('l1', 'tag', { x: 700, y: 360, text: '1. ONODA', style: 'alb', size: 46, r: -.03, in: 'stamp', delay: 2.4 });
        s.add('pd', 'emoji', { x: 600, y: 650, e: '🐼', size: 180, in: 'pop', delay: 3.2 });
        s.add('yt', 'yeti', { x: 860, y: 900, s: .55, in: 'pop', delay: 4.0 });
      }),
      B('rade badumts', 'L-a găsit | pe *primul* de pe listă.', s => {
        s.add('ck', 'tag', { x: 900, y: 360, text: 'GĂSIT!', style: 'verde', size: 50, in: 'stamp', delay: .4 });
      }),
      B('explica', 'Dar Onoda nu se predă. | Vrea *ordin* | de la comandantul lui.', s => {
        s.clear(); JG(s); s.add('on', 'person', { kind: 'onoda', x: 540, y: 1000, s: 1.05, pose: 'stop', mood: 'angry' });
        s.add('b', 'bubble', { x: 760, y: 420, text: 'DOAR CU ORDIN!', tail: [-.5, 1], delay: 1.4 });
      }),
      B('socata', 'Japonia îl caută | pe fostul comandant. | Între timp, devenise *librar*.', s => {
        s.clear(); s.add('lb', 'person', { kind: 'librar', x: 400, y: 1000, s: 1.05, pose: 'hand', mood: 'shock', in: 'drop', delay: .3 });
        s.add('bk', 'emoji', { x: 790, y: 720, e: '📚', size: 220, in: 'pop', delay: 2.0 });
        s.add('t', 'tag', { x: 540, y: 330, text: 'FOST MAIOR, ACUM LIBRAR', style: 'galben', size: 46, r: -.04, in: 'stamp', delay: 2.4 }); s.fx('boing', 2.3);
      }),
      B('explica', 'Omul zboară pe insulă | și îi citește ordinul: | „Gata. Poți să vii *acasă*.”', s => {
        s.clear(); JG(s); s.add('lb', 'person', { kind: 'librar', x: 300, y: 1000, s: .95, pose: 'point', mood: 'smug', talk: true, in: 'slideL' });
        s.add('on', 'person', { kind: 'onoda', x: 780, y: 1000, s: .95, pose: 'rest', mood: 'shock', in: 'slideR' });
        s.add('b', 'bubble', { x: 420, y: 420, text: 'POȚI SĂ VII ACASĂ.', tail: [-.3, 1], delay: 2.4 }); s.fx('chime', 2.6);
      }),
      B('umeri', 'După *29 de ani*, | Onoda se predă. | În uniformă. | Cu arma *curată lună*.', s => {
        s.clear(); s.day(.4); s.set('hud', { emu: 'DA' });
        s.add('on', 'person', { kind: 'onoda', x: 360, y: 1000, s: 1.05, pose: 'hand', mood: 'normal' });
        s.add('sw', 'sword', { x: 760, y: 900, s: 1, in: 'grow', delay: 1.4 }); s.add('sp', 'sparkle', { x: 760, y: 720, r: 200, delay: 1.6 });
        s.add('t', 'tag', { x: 540, y: 330, text: 'S-A PREDAT: 1974', style: 'verde', size: 54, r: -.03, in: 'stamp', delay: 2.4 }); s.fx('taiko', 2.4);
      }),
      // --- poanta
      B('rade tada', 'El n-a crezut fluturașii | *29 de ani*. | Noi credem orice | de pe grupul de *WhatsApp* al blocului.', s => {
        s.clear(); s.out('hud');
        s.add('ph', 'emoji', { x: 540, y: 700, e: '📱', size: 300, in: 'drop', delay: 2.8 });
        s.add('t', 'tag', { x: 540, y: 330, text: 'GRUPUL BLOCULUI', style: 'verde', size: 54, r: -.04, in: 'stamp', delay: 3.4 });
      }),
      B('explica', 'Eu sunt *Tanti Geta*.', s => {
        s.clear(); s.add('id', 'prop', { prop: 'buletin', args: GETA_ID });
      }),
      B('banuitoare', 'Data viitoare: | orașul în care oamenii | au dansat | până au căzut din picioare.', s => {
        s.clear(); s.add('dv', 'text', { x: 540, y: 330, text: 'DATA VIITOARE:', size: 78 });
        s.add('d', 'emoji', { x: 420, y: 750, e: '💃', size: 260, in: 'pop' }); s.add('d2', 'emoji', { x: 700, y: 760, e: '🕺', size: 240, in: 'pop', delay: .4 });
        s.add('t1', 'tag', { x: 540, y: 480, text: 'EPIDEMIA DE DANS', style: 'rosu', size: 52, r: -.03, in: 'stamp', delay: 1.0 });
      }, { sticker: 'galben FOLLOW' }),
    ],
  });
})();
