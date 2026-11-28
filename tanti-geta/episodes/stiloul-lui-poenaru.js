/* Români de necrezut #3: Petrache Poenaru și „condeiul portăreț” (strămoșul stiloului).
   Fapte: născut în 1799, în Vâlcea (Benești). În 1821 a fost secretarul lui Tudor Vladimirescu. A studiat la Viena
   și la Paris. Pe 25 mai 1827 a primit în Franța brevetul nr. 3208 pentru „condeiul portăreț fără sfârșit,
   alimentându-se însuși cu cerneală” (plume portable sans fin, qui s'alimente elle-même avec de l'encre);
   corpul-rezervor era făcut dintr-o pană mare de lebădă. Invenția nu a fost produsă în serie. E considerat primul
   român care a călătorit cu trenul și a fost unul dintre marii organizatori ai învățământului din Țara Românească. */
(function () {
  const GETA_ID = ['BULETIN DE BLOC', 'NUME: TANTI GETA', 'FUNCȚIA: VECINĂ, ETAJ 3', 'SURSA: GEAMUL'];
  const CV = { x: 830, y: 1300, s: .98, hud: 1, title: 'CV-UL LUI POENARU', items: ['Revoluționar', 'Inventator', 'Primul pe tren', 'Pune școli'], done: 0, in: 'slideR' };

  registerEpisode('⭐ Stiloul lui Poenaru (scene)', {
    title: 'Stiloul lui Poenaru',
    serie: ['ROMÂNI DE NECREZUT', '#3'],
    music: 'baroc', musicLevel: .26, animIntro: true,
    beats: [
      // --- HOOK
      B('socata', 'Un român | a patentat un *stilou* | la Paris.', s => {
        s.add('fp', 'fpen', { x: 540, y: 760, s: 1.05, drip: 1, in: 'drop' }); s.fx('impact', .25);
        s.add('fl', 'flag', { c: 'fr', x: 170, y: 980, s: .6, in: 'grow', delay: .9 });
        s.add('t', 'tag', { x: 560, y: 300, text: 'INVENTAT DE UN ROMÂN', style: 'galben', size: 50, r: -.04, in: 'stamp', delay: 1.4 });
      }),
      B('banuitoare zoom', 'În *1827*. | Cu peste 60 de ani | înainte de *Turnul Eiffel*.', s => {
        s.clear(); s.add('yr', 'tag', { x: 300, y: 330, text: '1827', style: 'negru', size: 80, r: -.06, in: 'stamp' });
        s.add('tw', 'eiffel', { x: 720, y: 1000, s: .7, in: 'grow', delay: 1.4 });
        s.add('x', 'xmark', { x: 720, y: 680, s: 1.1, delay: 2.4 }); s.fx('boing', 2.4);
      }),
      B('vesela', 'Sunt *Tanti Geta*, | și azi bârfim… | *papetărie*.', s => {
        s.clear(); s.add('id', 'prop', { prop: 'buletin', args: GETA_ID });
        s.add('p', 'emoji', { x: 860, y: 330, e: '✏️', size: 150, in: 'pop', delay: 1.5 });
      }),
      // --- cine e
      B('explica', '*Petrache Poenaru*. | Născut în *1799*, | într-un sat din *Vâlcea*.', s => {
        s.clear(); s.add('pp', 'person', { kind: 'poenaru', x: 360, y: 960, s: 1.05, pose: 'wave', mood: 'smug', in: 'slideL' });
        s.add('fl', 'flag', { c: 'ro', x: 760, y: 960, s: .7, in: 'grow', delay: .5 });
        s.add('t', 'tag', { x: 760, y: 330, text: 'VÂLCEA, 1799', style: 'galben', size: 50, r: .05, in: 'stamp', delay: 1.6 });
        s.add('hud', 'checklist', { ...CV, delay: 2.4 });
      }),
      B('socata', 'La *22 de ani* | e secretarul lui *Tudor Vladimirescu*. | În plină revoluție!', s => {
        s.clear(); s.add('td', 'person', { kind: 'tudor', x: 680, y: 960, s: 1.05, pose: 'point', mood: 'angry', in: 'drop' }); s.fx('taiko', .1);
        s.add('pp', 'person', { kind: 'poenaru', x: 270, y: 980, s: .85, pose: 'hand', mood: 'shock', in: 'slideL', delay: .6 });
        s.add('t', 'tag', { x: 540, y: 320, text: 'REVOLUȚIA DIN 1821', style: 'rosu', size: 52, r: -.04, in: 'stamp', delay: 1.6 });
        s.set('hud', { done: 1 });
      }),
      B('explica', 'Apoi pleacă la studii: | *Viena*, | apoi *Paris*.', s => {
        s.clear();
        s.add('v', 'tag', { x: 330, y: 560, text: 'VIENA', style: 'albastru', size: 70, r: -.06, in: 'stamp', delay: .4 });
        s.add('p', 'tag', { x: 720, y: 760, text: 'PARIS', style: 'rosu', size: 80, r: .05, in: 'stamp', delay: 1.4 });
        s.add('pp', 'person', { kind: 'poenaru', x: 540, y: 1000, s: .8, pose: 'point', mood: 'smug', in: 'pop', delay: .2 });
      }),
      // --- problema și invenția
      B('suparata', 'Pe vremea aia scriai cu *pana*: | o înmuiai în călimară… | la fiecare *două cuvinte*.', s => {
        s.clear(); s.add('iw', 'inkwell', { x: 680, y: 960, s: 1.1, in: 'drop' });
        s.add('q', 'quill', { x: 560, y: 700, s: .95, in: 'pop', delay: .3 });
        s.add('t', 'tag', { x: 300, y: 380, text: 'ÎNMOAIE. SCRIE. ÎNMOAIE.', style: 'negru', size: 40, r: -.05, in: 'stamp', delay: 2.4 });
        s.fx('scribble', .8); s.fx('scribble', 1.9);
      }),
      B('mirata', 'Poenaru face o pană | care își ia cerneala | *singură*.', s => {
        s.clear(); s.add('q', 'quill', { x: 540, y: 820, s: 1.05, write: 1, ink: 1 }); s.fx('scribble', .3); s.fx('scribble', 1.0);
        s.add('sp', 'sparkle', { x: 540, y: 600, r: 300, delay: 1.2 }); s.fx('chime', 1.4);
        s.add('t', 'tag', { x: 540, y: 320, text: 'FĂRĂ CĂLIMARĂ!', style: 'galben', size: 60, r: .04, in: 'stamp', delay: 1.8 });
      }),
      B('explica', 'Corpul era făcut | dintr-o pană mare de *lebădă*, | plină cu cerneală.', s => {
        s.clear(); s.add('sw', 'emoji', { x: 300, y: 720, e: '🦢', size: 260, in: 'slideL' });
        s.add('q', 'quill', { x: 760, y: 900, s: 1.0, ink: 1, in: 'pop', delay: 1.2 });
      }),
      B('socata kaching', '*25 mai 1827*: | primește *brevet* | de la francezi.', s => {
        s.clear(); s.add('pt', 'patent', { x: 540, y: 680, s: .9, in: 'drop', sealAt: 1.4 }); s.fx('stamp', 1.45);
        s.set('hud', { done: 2 });
      }),
      B('explica', 'Numele oficial: | „Condeiul portăreț fără sfârșit, | alimentându-se însuși | cu *cerneală*.”', s => {
        s.clear(); s.add('c', 'prop', { prop: 'carnet', args: ['NUMELE OFICIAL', '„Condeiul portăreț fără sfârșit, alimentându-se însuși cu cerneală”', '– brevetul nr. 3208'] });
      }),
      B('rade badumts', 'Mai scurt | nu se putea.', s => {
        s.add('t', 'tag', { x: 760, y: 330, text: '8 CUVINTE', style: 'rosu', size: 50, r: .08, in: 'stamp', delay: .2 });
      }),
      // --- restul vieții
      B('mirata', 'E și *primul român* | care a mers | cu *trenul*.', s => {
        s.clear(); s.add('tr', 'train', { x: 720, y: 860, s: .9, n: 2, lab: 'CLASA I', in: 'slideR' }); s.fx('choo', .4);
        s.add('t', 'tag', { x: 540, y: 330, text: 'PRIMUL ROMÂN PE TREN', style: 'galben', size: 48, r: -.04, in: 'stamp', delay: 1.8 });
        s.set('hud', { done: 3 });
      }),
      B('explica', 'Iar acasă | pune pe picioare | *școli* prin toată țara.', s => {
        s.clear(); s.add('a', 'emoji', { x: 300, y: 720, e: '🏫', size: 220, in: 'pop' });
        s.add('b', 'emoji', { x: 560, y: 640, e: '📚', size: 200, in: 'pop', delay: .5 });
        s.add('c', 'emoji', { x: 810, y: 720, e: '🎓', size: 200, in: 'pop', delay: 1.0 });
        s.set('hud', { done: 4 }); s.fx('ding', 1.6);
      }),
      B('umeri trist', 'Doar că stiloul lui | n-a fost produs | *niciodată* în serie.', s => {
        s.clear(); s.out('hud'); s.add('fp', 'fpen', { x: 540, y: 760, s: .95 }); s.dim('fp', .5);
        s.add('t', 'tag', { x: 540, y: 330, text: 'PRODUSE: 0', style: 'negru', size: 60, r: -.04, in: 'stamp', delay: 1.2 }); s.fx('trist', .9);
      }),
      B('rade', 'Și azi? | Toată lumea scrie | pe *telefon*.', s => {
        s.clear(); s.add('ph', 'emoji', { x: 540, y: 700, e: '📱', size: 340, in: 'drop' });
      }),
      B('rade tada', 'Iar la Poștă, | pixul e tot *legat cu sfoară*… | și nu scrie.', s => {
        s.clear(); s.add('px', 'pixsfoara', { x: 540, y: 820, s: 1.1, fail: 1, in: 'grow' });
      }),
      B('explica', 'Eu sunt *Tanti Geta*.', s => {
        s.clear(); s.add('id', 'prop', { prop: 'buletin', args: GETA_ID });
      }),
      B('banuitoare', 'Data viitoare: | soldatul care a luptat *29 de ani*… | într-un război terminat.', s => {
        s.clear(); s.add('dv', 'text', { x: 540, y: 330, text: 'DATA VIITOARE:', size: 78 });
        s.add('on', 'person', { kind: 'onoda', x: 540, y: 1000, s: 1, pose: 'hips', mood: 'angry', in: 'drop' });
        s.add('t1', 'tag', { x: 540, y: 480, text: '29 DE ANI ÎN JUNGLĂ', style: 'rosu', size: 50, r: -.03, in: 'stamp', delay: .9 });
      }, { sticker: 'galben FOLLOW' }),
    ],
  });
})();
