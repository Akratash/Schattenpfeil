import { State } from '../systems/State';

/**
 * Dorfbewohner von Mondhain. Jede Seite ist ein Dialogfenster (erste Zeile = Name).
 * Die Texte haengen vom Spielstand ab (Flags in State.flags).
 */
export interface Talk { pages: string[]; then?: 'intro' | 'quest-ring' | 'ring-reward' | 'land1' }

const boss = () => State.bosses.includes('grimmzahn');

export const NPCS: Record<string, { name: string; talk: () => Talk }> = {
  aeltester: {
    name: 'Ältester Bertram',
    talk: () => {
      const n = 'Ältester Bertram\n';
      if (boss()) return { then: State.has('land1-done') ? undefined : 'land1', pages: [
        n + 'Du hast Grimmzahn besiegt und den ersten Mondsplitter zurückgebracht! Der Mondstein leuchtet schon ein wenig heller.',
        n + 'Sieben Splitter fehlen noch. Der nächste soll in den Nebelsümpfen liegen. (Land 2 kommt bald.)',
      ] };
      if (State.has('intro')) return { pages: [n + 'Grimmzahns Höhle liegt im Osten, am Ende des Waldwegs. Gib gut auf dich acht, Nyra.'] };
      return { then: 'intro', pages: [
        n + 'Nyra, gut, dass du wach bist. Heute Nacht ist der Mondstein über unserem Dorf zersprungen.',
        n + 'Acht Splitter sind über das Land gefallen. Ohne den Mondstein wird die Dunkelheit mit jeder Nacht stärker.',
        n + 'Ein Splitter fiel in den Goldhainwald, mitten in Grimmzahns Höhle. Das alte Biest bewacht ihn jetzt.',
        n + 'Nimm deinen Bogen und geh nach Osten. Sprich vorher mit den Leuten im Dorf, sie können dir helfen.',
      ] };
    },
  },
  hilde: {
    name: 'Hilde',
    talk: () => {
      const n = 'Hilde\n';
      if (State.has('ring-done')) return { pages: [n + 'Der Ring glänzt wieder wie neu. Pass gut auf dich auf da draußen, Kind.'] };
      if (State.has('ring')) return { then: 'ring-reward', pages: [n + 'Mein Mondring! Du hast ihn gefunden! Hier, nimm etwas Gold und einen Rat meiner Großmutter.'] };
      if (State.has('quest-ring')) return { pages: [n + 'Der Ring liegt bestimmt noch im Süden des Waldes, hinter dem kleinen Teich, wo kaum jemand hingeht.'] };
      return { then: 'quest-ring', pages: [
        n + 'Ach, Nyra! Ich habe beim Pilzesammeln im Wald meinen Mondring verloren.',
        n + 'Es war irgendwo im Süden, hinter dem kleinen Teich. Dort wachsen dichte Büsche. Bringst du ihn mir zurück?',
      ] };
    },
  },
  jaeger: {
    name: 'Jäger Konrad',
    talk: () => {
      const n = 'Jäger Konrad\n';
      if (boss()) return { then: State.has('land1-done') ? undefined : 'land1', pages: [n + 'Grimmzahn besiegt? Mit diesem kleinen Bogen? Respekt, Nyra.'] };
      return { pages: [
        n + 'Im Wald streifen Wölfe in Rudeln umher. Bleib in Bewegung und weich mit der Rolle aus.',
        n + 'Die Kobolde werfen Speere aus der Ferne, und die Gnolle stürmen los, wenn sie rot werden. Dann schnell zur Seite!',
      ] };
    },
  },
  kind: {
    name: 'Lio',
    talk: () => ({ pages: ['Lio\nWusstest du, dass man mit Pfeilen Feuerschalen anzünden kann? Das hat mir der Jäger erzählt!'] }),
  },
  frau: {
    name: 'Mara',
    talk: () => ({ pages: ['Mara\nDer Mondschrein hier am Platz heilt dich und speichert deinen Weg. Stell dich einfach davor.'] }),
  },
  bauer: {
    name: 'Bauer Jost',
    talk: () => ({ pages: [
      'Bauer Jost\nSeit der Mondstein zersprungen ist, wachsen meine Rüben ganz schief.',
      'Bauer Jost\nGold findest du bei Monstern, in Truhen und manchmal im hohen Gras. Ältester Bartmann vor dem Laden nimmt es gern.',
    ] }),
  },
};
