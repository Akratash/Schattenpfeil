import { State } from '../systems/State';

/** Aktuelles Ziel fuer die Anzeige oben links, abhaengig vom Spielstand. */
export function currentGoal(): string {
  const boss = State.bosses.includes('grimmzahn');
  const m = State.map;
  let main: string;
  if (State.has('land4-done')) main = State.ngp >= 10 ? 'New Game+ 10 geschafft!' : `Land 4 geschafft! Bertram bietet New Game+ ${State.ngp + 1} an`;
  else if (State.has('splitter-4')) main = m === 'mondhain' ? 'Bring den vierten Splitter zu Bertram' : 'Bring den vierten Splitter zu Bertram nach Mondhain';
  else if (State.has('land3-done')) {
    if (m === 'mondhain') main = 'Geh durch den Goldhainwald nach Norden';
    else if (m === 'goldhain') main = 'Die Glutwüste liegt nördlich der alten Lichtung';
    else if (m === 'krater') {
      if (!State.has('krater-feuer')) main = 'Entzünde die drei Schalen mit Feuerpfeilen';
      else if (!State.has('krater-dunkel')) main = 'Triff die drei Kristalle im Dunkeln';
      else if (!State.has('krater-stein')) main = 'Schieb den Steinblock auf die Platte';
      else if (!State.has('key-glutgeist')) main = 'Hol den Schlüssel aus der Truhe';
      else if (!State.bosses.includes('glutgeist')) main = 'Besiege den Glutgeist';
      else main = State.has('windpfeile') ? 'Auf zum Sonnentempel im Norden der Wüste' : 'Öffne die Truhe des Glutgeists';
    }
    else if (m === 'sonnentempel') {
      if (!State.has('sonne-wind1')) main = 'Schieß den Block auf der Insel auf die Platte';
      else if (!State.has('sonne-wind2')) main = 'Beide Blöcke auf die Platten: mit Hand und Wind';
      else if (!State.has('sonne-dunkel')) main = 'Entzünde die vier Schalen im Dunkeln';
      else if (!State.has('key-karuun')) main = 'Hol den Schlüssel aus der Truhe';
      else main = 'Besiege Karuun';
    }
    else if (m !== 'wueste') main = 'Die Glutwüste liegt nördlich vom Goldhainwald';
    else main = State.has('windpfeile') ? 'Finde den Sonnentempel im Norden' : 'Finde den Glutkrater im Osten';
  }
  else if (State.has('splitter-3')) main = m === 'mondhain' ? 'Bring den dritten Splitter zu Bertram' : 'Bring den dritten Splitter zu Bertram nach Mondhain';
  else if (State.has('land2-done')) {
    if (m === 'mondhain') main = 'Geh nach Westen zur Sonnenküste';
    else if (m === 'kueste') main = 'Finde die Korallengrotte im Westen';
    else if (m !== 'grotte') main = 'Die Sonnenküste liegt westlich von Mondhain';
    else if (!State.has('grotte-kristall')) main = 'Triff alle vier Kristalle in 5 Sekunden';
    else if (!State.has('grotte-stein')) main = 'Block auf die Platte und beide Schalen entzünden';
    else if (!State.has('bombenpfeile')) main = 'Hol dir den Schatz aus der Kammer';
    else if (!State.has('grotte-dunkel')) main = 'Triff die drei Kristalle im Dunkeln';
    else if (!State.has('key-tintakor')) main = 'Hol den Schlüssel aus der Truhe';
    else main = 'Besiege Tintakor';
  }
  else if (State.has('splitter-2')) main = m === 'mondhain' ? 'Bring den zweiten Splitter zu Bertram' : 'Bring den zweiten Splitter zu Bertram nach Mondhain';
  else if (State.has('land1-done')) {
    if (m === 'mondhain') main = State.has('quest-sumpf') ? 'Geh nach Süden in die Nebelsümpfe' : 'Sprich mit Ältestem Bertram (Haus im Norden)';
    else if (m === 'goldhain' || m === 'hoehle') main = 'Die Nebelsümpfe liegen südlich von Mondhain';
    else if (m === 'nebel') main = 'Finde den Moortempel im Südosten';
    else if (!State.has('tempel-kristall')) main = 'Triff alle drei Kristalle schnell hintereinander';
    else if (!State.has('tempel-stein')) main = 'Schieb beide Steinblöcke auf die Platten';
    else if (!State.has('feuerpfeile')) main = 'Hol dir den Schatz aus der Kammer';
    else if (!State.has('tempel-dunkel')) main = 'Entzünde die vier Feuerschalen im Dunkeln';
    else if (!State.has('key-quakmor')) main = 'Hol den Schlüssel aus der Truhe';
    else main = 'Besiege Quakmor';
  }
  else if (boss) main = m === 'mondhain' ? 'Bring den Mondsplitter zu Bertram (Haus im Norden)' : 'Bring den Mondsplitter zu Bertram nach Mondhain (Westen)';
  else if (!State.has('intro')) main = m === 'mondhain' ? 'Sprich mit Ältestem Bertram (Haus im Norden)' : 'Sprich mit Ältestem Bertram in Mondhain';
  else if (m === 'mondhain') main = 'Geh nach Osten in den Goldhainwald';
  else if (m === 'goldhain') main = 'Finde Grimmzahns Höhle ganz im Osten';
  else if (!State.has('hoehle-feuer')) main = 'Entzünde beide Feuerschalen mit Pfeilen';
  else if (!State.has('hoehle-stein')) main = 'Schieb den Steinblock auf die Druckplatte';
  else if (!State.has('key-grimmzahn')) main = 'Hol den Schlüssel aus der Truhe';
  else main = 'Besiege Grimmzahn';

  // Nebenaufgaben (hoechstens zwei anzeigen)
  const side: string[] = [];
  if (State.has('quest-ring') && !State.has('ring-done')) side.push(State.has('ring') ? 'Bring Hilde ihren Ring' : 'Hildes Ring (Süden, hinter dem Teich)');
  if (State.has('quest-katze') && !State.has('katze-done')) side.push(State.has('katze') ? 'Bring Mimi zu Lio' : 'Lios Katze Mimi (Sumpf, Südwesten)');
  if (State.has('quest-schleim') && !State.has('schleim-done')) side.push(State.has('schleim-erledigt') ? 'Zurück zu Jäger Konrad' : `Moorschleime ${Math.min(8, State.counts.schleim ?? 0)}/8`);
  if (State.has('quest-blueten') && !State.has('blueten-done')) {
    const n = ['bluete1', 'bluete2', 'bluete3'].filter((b) => State.has(b)).length;
    side.push(n >= 3 ? 'Bring Morla die Blüten' : `Irrlichtblüten ${n}/3`);
  }
  if (State.has('quest-perlen') && !State.has('perlen-done')) {
    const n = ['perle1', 'perle2', 'perle3'].filter((b) => State.has(b)).length;
    side.push(n >= 3 ? 'Bring Ole die Perlen' : `Oles Perlen ${n}/3`);
  }
  if (State.has('quest-kelche') && !State.has('kelche-done')) {
    const n = ['kelch1', 'kelch2', 'kelch3'].filter((b) => State.has(b)).length;
    side.push(n >= 3 ? 'Bring Samira die Kelche' : `Samiras Goldkelche ${n}/3`);
  }
  if (State.has('quest-spinnen') && !State.has('spinnen-done')) side.push(State.has('spinnen-erledigt') ? 'Zurück zu Hamid' : `Sandspinnen ${Math.min(10, State.counts.spinnen ?? 0)}/10`);
  if (State.has('flaschenpost') && !State.chests.includes('rotbart')) side.push('Rotbarts Schatz (Nordwesten, Bombenpfeile)');
  return main + side.slice(0, 2).map((x) => '\nNebenaufgabe: ' + x).join('');
}
