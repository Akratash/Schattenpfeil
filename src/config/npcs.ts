import { State } from '../systems/State';

/**
 * Dorfbewohner von Mondhain und Leute in den Sümpfen. Jede Seite ist ein Dialogfenster (erste Zeile = Name).
 * Die Texte haengen vom Spielstand ab (Flags in State.flags).
 */
export type TalkThen = 'intro' | 'quest-ring' | 'ring-reward' | 'land1' | 'land2' | 'land3' | 'land4' | 'ngplus' | 'quest-kelche' | 'kelche-reward' | 'quest-spinnen' | 'spinnen-reward' | 'sumpf' | 'quest-perlen' | 'perlen-reward'
  | 'quest-katze' | 'katze-reward' | 'quest-schleim' | 'schleim-reward' | 'quest-blueten' | 'blueten-reward';
export interface Talk { pages: string[]; then?: TalkThen }

const boss = () => State.bosses.includes('grimmzahn');
const land1 = () => State.has('land1-done');
const kelchCount = () => ['kelch1', 'kelch2', 'kelch3'].filter((b) => State.has(b)).length;
const bluetenCount = () => ['bluete1', 'bluete2', 'bluete3'].filter((b) => State.has(b)).length;

export const NPCS: Record<string, { name: string; talk: () => Talk }> = {
  aeltester: {
    name: 'Ältester Bertram',
    talk: () => {
      const n = 'Ältester Bertram\n';
      if (State.has('land4-done')) return { then: 'ngplus', pages: [
        n + 'Vier Splitter, Nyra. Der Mondstein ist schon halb geheilt. Nachts leuchtet er wie ein kleiner Mond über dem Dorf.',
        n + 'Bis der Weg zum fünften Splitter frei ist, kannst du die Reise noch einmal antreten. Die Monster sind dann stärker, aber du auch.',
      ] };
      if (State.has('splitter-4')) return { then: 'land4', pages: [
        n + 'Der vierte Splitter! Er ist ganz warm, wie ein Stein in der Mittagssonne. Und Karuun ist fort? Du bist unglaublich.',
        n + 'Die Hälfte ist geschafft. Vier Splitter fehlen noch, aber heute Abend feiern wir!',
      ] };
      if (State.has('land3-done')) return { pages: [
        n + 'Der vierte Splitter fiel in die Glutwüste. Der Weg dorthin führt durch den Goldhainwald, an der alten Lichtung vorbei nach Norden.',
        n + 'Im Sonnentempel haust Karuun, ein Sturmtengu. Vor dem Tempel tobt ein heißer Sturm. Man sagt, nur wer den Wind selbst beherrscht, kommt hinein.',
        n + 'Im Glutkrater im Osten der Wüste soll ein Feuergeist etwas bewachen, das dir hilft. Und such die Karawane, die Händler dort wissen viel.',
      ] };
      if (State.has('splitter-3')) return { then: 'land3', pages: [
        n + 'Der dritte Splitter! Er glänzt wie Perlmutt. Und Tintakor ist zurück in der Tiefe? Unglaublich.',
        n + 'Fünf Splitter fehlen noch. Der Mondstein leuchtet jetzt so hell, dass man ihn nachts vom Wald aus sieht.',
      ] };
      if (State.has('land2-done')) return { pages: [
        n + 'Der dritte Splitter fiel an die Sonnenküste, westlich vom Dorf. Fischer erzählen von einem Riesenkraken in der Korallengrotte.',
        n + 'In der Grotte sollen die alten Wächter Bombenpfeile versteckt haben. Damit sprengst du sogar Felsen.',
      ] };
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
  ole: {
    name: 'Fischer Ole',
    talk: () => {
      const n = 'Fischer Ole\n';
      const perlen = ['perle1', 'perle2', 'perle3'].filter((b) => State.has(b)).length;
      if (State.has('perlen-done')) return { pages: [n + 'Die Perlen hängen jetzt an der Kette meiner Frau. Sie singt seitdem den ganzen Tag. Danke, Mädchen!'] };
      if (State.has('quest-perlen') && perlen >= 3) return { then: 'perlen-reward', pages: [n + 'Alle drei Perlen! Du hast schärfere Augen als eine Möwe. Hier, nimm das.'] };
      if (State.has('quest-perlen')) return { pages: [n + `${perlen} von 3 Perlen. Eine liegt bestimmt am Ende von meinem Steg, eine auf der Sandbank im Osten. Und eine in der kleinen Bucht hinter dem Felsen.`] };
      return { then: 'quest-perlen', pages: [
        n + 'Ahoi! Seit Tintakor in der Grotte haust, traut sich kein Fisch mehr an die Küste. Und meine Perlen hat die Flut auch noch geklaut.',
        n + 'Drei Stück waren es. Findest du sie? Ich zahle gut, so gut ein alter Fischer eben zahlen kann.',
        n + 'Ach, und wenn du Flaschenpost findest: Käpt\'n Rotbart hat hier früher seinen Schatz versteckt. Sagt man.',
      ] };
    },
  },
  samira: {
    name: 'Samira',
    talk: () => {
      const n = 'Samira\n';
      const k = kelchCount();
      if (State.has('kelche-done')) return { pages: [n + 'Die Kelche stehen wieder im Zelt meiner Mutter. Möge der Wind dir immer im Rücken stehen, Nyra.'] };
      if (State.has('quest-kelche') && k >= 3) return { then: 'kelche-reward', pages: [
        n + 'Alle drei Goldkelche! Meine Familie wird dir das nie vergessen.',
        n + 'Nimm etwas Gold. Und meinen Segen, er ist mehr wert als Gold.',
      ] };
      if (State.has('quest-kelche')) return { pages: [n + `${k} von 3 Kelchen. Der Sturm hat sie weit getragen: in den Nordwesten, an den Westrand und in die alte Ruine im Südosten. Die Ruine ist zugemauert, da hilft nur Gewalt.`] };
      return { then: 'quest-kelche', pages: [
        n + 'Ein Mondkind in der Oase? Willkommen. Setz dich in den Schatten, die Sonne hier ist gnadenlos.',
        n + 'Ein Sandsturm hat drei Goldkelche aus unserem Zelt geweht. Sie sind seit Generationen in meiner Familie.',
        n + 'Wenn du sie findest, bekommst du etwas, das kein Händler verkauft. Und siehst du den Stein auf der Insel im Teich? Den bewegt nur der Wind.',
      ] };
    },
  },
  hamid: {
    name: 'Karawanenführer Hamid',
    talk: () => {
      const n = 'Karawanenführer Hamid\n';
      if (State.has('spinnen-done')) return { pages: [n + 'Meine Kamele schlafen wieder ruhig. Ein Rat: Zyklopen stürmen los, wenn ihr Auge rot glüht. Dann zur Seite rollen!'] };
      if (State.has('spinnen-erledigt')) return { then: 'spinnen-reward', pages: [n + 'Zehn Sandspinnen? Bei allen Dünen! Hier, ehrlich verdient.'] };
      if (State.has('quest-spinnen')) return { pages: [n + `Bisher ${Math.min(10, State.counts.spinnen ?? 0)} von 10 Sandspinnen. Sie lauern überall im Sand, besonders hier im Süden.`] };
      return { then: 'quest-spinnen', pages: [
        n + 'Halt, Reisende! Ach, du bist das Mädchen aus Mondhain. Gut, dass du kommst.',
        n + 'Sandspinnen beißen meine Kamele, sobald es dunkel wird. Erledige zehn von ihnen, dann zahle ich gut.',
        n + 'Und wenn du zum Sonnentempel willst: Der Sturm vor dem Tor lässt niemanden durch. Frag im Glutkrater im Osten nach, da liegt etwas, das den Wind bändigt.',
      ] };
    },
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
