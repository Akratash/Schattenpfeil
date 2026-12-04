// Nyra, uebernommen aus Schattenpfeil v1 (16 x 24 Pixel). Wird in Meilenstein 1 durch ein ausfuehrlicheres Sprite ersetzt.
export const PAL = { K: '#0e0a14', h: '#241c34', H: '#4c3e6a', c: '#16141f', C: '#2a2840', D: '#46446a', t: '#2ab0a4', s: '#f2d6c2', S: '#c9a08c', e: '#f0b040', l: '#3e2a20', L: '#6a4632', m: '#c8d2e0', M: '#7a8496', b: '#1e1612', r: '#c0607a', w: '#ffffff' };
export const UPPER = {
  down: ['......KKKK......', '.....KCDDCK.....', '....KCDDDDCK....', '...KCDhhhhDCK...', '...KChHhhHhCK...', '...KhhssssshK...', '...KhsesseshK...', '...KhssSSsshK...', '...KhhSrrShhK...', '..KhhKSSSSKhhK..', '..KhCKmttmKChK..', '.KhCCDtCCtDCChK.', '.KhCDLlttlLDChK.', '.KsCDllmmllDCsK.', '.KSCcLlmmlLcCSK.', '..KCcDllllDcCK..', '..KCcCDttDCcCK..', '..KCccCCCCccCK..'],
  up:   ['......KKKK......', '.....KCDDCK.....', '....KCDDDDCK....', '...KCDCCCCDCK...', '...KCCCCCCCCK...', '...KCCCCCCCcK...', '...KcCCCCCCcK...', '...KhcCCCCchK...', '...KhhcccchhK...', '..KhhHhhhhHhhK..', '..KhCKhHHhKChK..', '.KhCCDhhhhDCChK.', '.KhCDCHhhHCDChK.', '.KsCDCChhCCDCsK.', '.KSCcCCCCCCcCSK.', '..KCcDCCCCDcCK..', '..KCcCDttDCcCK..', '..KCccCCCCccCK..'],
  side: ['......KKKK......', '.....KCDDDK.....', '....KCCDDDDK....', '...KCCChhhDCK...', '...KCChhHhssK...', '..KCChhhsssssK..', '..KCChhhssesK...', '..KCChhhsSssK...', '..KCChhhsSrK....', '..KhCChhKSSK....', '.KhhCCKmttK.....', '.KhhCCDtCCDK....', '.KhCCDLlttLK....', '.KhCDllmmlsK....', '..KCcLlmmlSK....', '..KCcDllllDK....', '..KCcCDttDCK....', '..KCccCCCCcK....'],
};
export const LEGS = {
  front: [['...KcccKKcccK...', '....KlLK.KLlK...', '....KlLK.KLlK...', '....KbbK.KbbK...', '...KbbbK.KbbbK..', '....KKK...KKK...'],
          ['...KcccKKcccK...', '....KlLK.KLlK...', '....KbbK.KLlK...', '...KbbbK.KbbK...', '....KKK.KbbbK...', '.........KKK....']],
  side:  [['...KcccCCccK....', '....KlLKKlLK....', '....KlLKKlLK....', '....KbbKKbbK....', '....KbbbKbbbK...', '.....KKK.KKK....'],
          ['...KcccCCccK....', '...KlLK..KlLK...', '..KlLK....KlLK..', '..KbbK....KbbK..', '.KbbbK....KbbbK.', '..KKK......KKK..']],
};
