import { State } from '../systems/State';

/**
 * Dorfbewohner von Mondhain und Leute in den Sümpfen. Jede Seite ist ein Dialogfenster (erste Zeile = Name).
 * Die Texte haengen vom Spielstand ab (Flags in State.flags).
 */
export type TalkThen = 'intro' | 'quest-ring' | 'ring-reward' | 'land1' | 'land2' | 'sumpf'
  | 'quest-katze' | 'katze-reward' | 'quest-schleim' | 'schleim-reward' | 'quest-blueten' | 'blueten-reward';
export interface Talk { pages: string[]; then?: TalkThen }

const boss = () => State.bosses.includes('grimmzahn');
const land1 = () => State.has('land1-done');
const bluetenCount = () => ['bluete1', 'bluete2', 'bluete3'].filter((b) => State.has(b)).length;

export const NPCS: Record<string, { name: string; talk: () => Talk }> = {
  aeltester: {
    name: 'Ältester Bertram',
    talk: () => {
      const n = 'Ältester Bertram\n';
      if (State.has('land2-done')) return { pages: [n + 'Zwei Splitter, Nyra! Ruh dich aus. Sobald der Nebel über der Küste sich hebt, brechen wir zum dritten auf.'] };
      if (State.has('splitter-2')) return { then: 'land2', pages: [
        n + 'Der zweite Mondsplitter! Und Quakmor ist besiegt? Die Sümpfe werden wieder atmen können.',
        n + 'Sieh nur, der Mondstein leuchtet schon heller. Sechs Splitter fehlen noch. Der nächste soll an der Sonnenküste liegen.',
      ] };
      if (land1()) {
        const pages = [
          n + 'Der zweite Splitter fiel in die Nebelsümpfe, südlich vom Dorf. Dort haust Quakmor, ein Froschkönig, so groß wie ein Haus.',
          n + 'Man sagt, er hat sich im alten Moortempel eingenistet. Im Tempel sollen noch Feuerpfeile der alten Wächter liegen.',
          n + 'Im Sumpf lebt auch Morla, die Kräuterhexe. Sie ist seltsam, aber sie meint es gut. Besuch sie in ihrer Hütte im Westen.',
        ];
        return State.has('quest-sumpf') ? { pages } : { then: 'sumpf', pages };
      }
      if (boss()) return { then: 'land1', pages: [
        n + 'Du hast Grimmzahn besiegt und den ersten Mondsplitter zurückgebracht! Der Mondstein leuchtet schon ein wenig heller.',
        n + 'Sieben Splitter fehlen noch. Der nächste liegt in den Nebelsümpfen im Süden. Ich gebe dir den Weg frei.',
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
      if (State.has('ring-done')) return { pages: [land1()
        ? n + 'In den Sümpfen wachsen Irrlichtblüten. Meine Großmutter sagte, die alte Morla tauscht dafür ihre besten Zauber.'
        : n + 'Der Ring glänzt wieder wie neu. Pass gut auf dich auf da draußen, Kind.'] };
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
      if (State.has('schleim-done')) return { pages: [n + 'Seit du die Schleime vertrieben hast, ist der Zaun wieder sauber. Panzerschnecken sind übrigens zäh. Ziel auf sie, wenn sie langsam kriechen.'] };
      if (State.has('schleim-erledigt')) return { then: 'schleim-reward', pages: [n + 'Acht Moorschleime? Du bist ja schneller als mein bester Hund! Hier, dein Lohn.'] };
      if (State.has('quest-schleim')) return { pages: [n + `Noch nicht fertig? Bisher ${Math.min(8, State.counts.schleim ?? 0)} von 8 Moorschleimen. Die grünen Glibber findest du überall im Sumpf.`] };
      if (land1()) return { then: 'quest-schleim', pages: [
        n + 'Nyra! Aus den Nebelsümpfen kriechen Moorschleime bis an unseren Zaun. Sie fressen alles, sogar Jost seine Rüben.',
        n + 'Erledige acht von ihnen, dann zahle ich dich gut. Abgemacht?',
      ] };
      if (boss()) return { then: 'land1', pages: [n + 'Grimmzahn besiegt? Mit diesem kleinen Bogen? Respekt, Nyra.'] };
      return { pages: [
        n + 'Im Wald streifen Wölfe in Rudeln umher. Bleib in Bewegung und weich mit der Rolle aus.',
        n + 'Die Kobolde werfen Speere aus der Ferne, und die Gnolle stürmen los, wenn sie rot werden. Dann schnell zur Seite!',
      ] };
    },
  },
  kind: {
    name: 'Lio',
    talk: () => {
      const n = 'Lio\n';
      if (State.has('katze-done')) return { pages: [n + 'Mimi schläft jetzt jede Nacht auf meinem Kissen. Danke, Nyra! Du bist die Beste!'] };
      if (State.has('katze')) return { then: 'katze-reward', pages: [n + 'MIMI! Du hast sie gefunden! Hier, das ist mein ganzes Erspartes. Und mein Glücksstein!'] };
      if (State.has('quest-katze')) return { pages: [n + 'Mimi mag Wasser eigentlich gar nicht. Aber sie schläft gern auf kleinen Inseln, wo die Hunde nicht hinkommen. Im Südwesten vom Sumpf vielleicht?'] };
      if (land1()) return { then: 'quest-katze', pages: [
        n + 'Nyra, Nyra! Meine Katze Mimi ist dem Nebel hinterhergelaufen, runter in die Sümpfe!',
        n + 'Ich darf da nicht hin, Mama sagt, da gibt es Schlangen. Bitte bring sie zurück!',
      ] };
      return { pages: [n + 'Wusstest du, dass man mit Pfeilen Feuerschalen anzünden kann? Das hat mir der Jäger erzählt!'] };
    },
  },
  frau: {
    name: 'Mara',
    talk: () => ({ pages: land1() ? [
      'Mara\nAlle zwei Stufen lernst du ein neues Talent. Und jede Stufe macht deine Pfeile etwas stärker und dein Herz etwas größer.',
      'Mara\nIm Sumpf gibt es Mondschreine wie hier. Nutze sie, bevor du in den Tempel gehst.',
    ] : ['Mara\nDer Mondschrein hier am Platz heilt dich und speichert deinen Weg. Stell dich einfach davor.'] }),
  },
  bauer: {
    name: 'Bauer Jost',
    talk: () => ({ pages: [
      'Bauer Jost\nSeit der Mondstein zersprungen ist, wachsen meine Rüben ganz schief.',
      land1()
        ? 'Bauer Jost\nGoldene Truhen gibt es nur nach schweren Rätseln und bei Bossen. Darin stecken gleich zwei Verbesserungen!'
        : 'Bauer Jost\nGold findest du bei Monstern, in Truhen und manchmal im hohen Gras. Ältester Bartmann vor dem Laden nimmt es gern.',
    ] }),
  },
  morla: {
    name: 'Morla',
    talk: () => {
      const n = 'Kräuterhexe Morla\n';
      if (State.has('blueten-done')) return { pages: [n + 'Quakmor hasst Feuer, Kindchen. Und wenn er in die Luft springt, lauf weg vom roten Schatten. Hihi.'] };
      if (State.has('quest-blueten') && bluetenCount() >= 3) return { then: 'blueten-reward', pages: [
        n + 'Alle drei Irrlichtblüten! Wie sie leuchten... Daraus braue ich einen feinen Trank.',
        n + 'Und du bekommst etwas, das kein Händler verkauft: ein Talent, ganz extra, nur von mir.',
      ] };
      if (State.has('quest-blueten')) return { pages: [n + `${bluetenCount()} von 3 Blüten. Sie wachsen an versteckten Ecken: ganz im Westen, ganz im Nordosten und tief im Süden.`] };
      return { then: 'quest-blueten', pages: [
        n + 'Na sieh mal an, ein Mondkind in meinem Sumpf! Keine Angst, ich beiße nur Kröten.',
        n + 'Du willst zu Quakmor? Dann brauchst du mehr als Mut. Bring mir drei Irrlichtblüten, dann lehre ich dich einen Trick.',
      ] };
    },
  },
};
