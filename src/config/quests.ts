import { State } from '../systems/State';

/** Aktuelles Ziel fuer die Anzeige oben links, abhaengig vom Spielstand. */
export function currentGoal(): string {
  const boss = State.bosses.includes('grimmzahn');
  let main: string;
  if (State.has('land1-done')) main = 'Land 1 geschafft! Land 2 folgt bald.';
  else if (boss) main = State.map === 'mondhain' ? 'Bring den Mondsplitter zu Bertram (Haus im Norden)' : 'Bring den Mondsplitter zu Bertram nach Mondhain (Westen)';
  else if (!State.has('intro')) main = State.map === 'mondhain' ? 'Sprich mit Ältestem Bertram (Haus im Norden)' : 'Sprich mit Ältestem Bertram in Mondhain';
  else if (State.map === 'mondhain') main = 'Geh nach Osten in den Goldhainwald';
  else if (State.map === 'goldhain') main = 'Finde Grimmzahns Höhle ganz im Osten';
  else if (!State.has('hoehle-feuer')) main = 'Entzünde beide Feuerschalen mit Pfeilen';
  else if (!State.has('hoehle-stein')) main = 'Schieb den Steinblock auf die Druckplatte';
  else if (!State.has('key-grimmzahn')) main = 'Hol den Schlüssel aus der Truhe';
  else main = 'Besiege Grimmzahn';
  const side = State.has('quest-ring') && !State.has('ring-done') ? (State.has('ring') ? '\nNebenaufgabe: Bring Hilde ihren Ring' : '\nNebenaufgabe: Hildes Ring (Süden, hinter dem Teich)') : '';
  return main + side;
}
