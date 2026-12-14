import { at, type Flag, type Position, type Text } from '../core/types'

type Letter = Position & { id: string; past: Text; future: Text; after?: Flag }
export const flightTime = 3.56

/** Pairs of notes on the same roof. These are local diversions, never
 * journal entries or conditions for the next crossing. */
export const letters: Letter[] = [
  {
    id: 'letter-ink',
    ...at(11.86, 0.13, -4.75),
    past: [
      '„Liebe Motte, bitte lauf nicht über die frische Tinte.“',
      '“Dear Motte, please keep off the wet ink.”',
    ],
    future: [
      'Unter dem letzten Wort ist ein Pfotenabdruck.',
      'There’s a paw print just below the last word.',
    ],
  },
  {
    id: 'letter-rain',
    ...at(-11.74, 0.51, -10.07),
    past: ['„Wer trommelt nachts auf meinen Fässern?“', '“Who keeps drumming on my barrels at night?”'],
    future: [
      '„Wenn es regnet, spielen hier die halben Dächer mit.“',
      '“When it rains, half the rooftops join in.”',
    ],
  },
  {
    id: 'letter-tea',
    ...at(11.08, 0.02, -26.32),
    after: 'water',
    past: [
      '„Für den Tisch am Geländer bitte noch einen Stuhl.“',
      '“One more chair for the table by the railing, please.”',
    ],
    future: [
      '„Den Platz in der Sonne hat der graue Kater.“',
      '“The seat in the sun belongs to the grey cat.”',
    ],
  },
  {
    id: 'letter-quay',
    ...at(4.3, 0.87, -46.04),
    after: 'water',
    past: [
      '„Papa, mein Schiff ist schon bis zur Schleuse gekommen!“',
      '“Dad, my boat made it all the way to the lock!”',
    ],
    future: [
      '„An der Schleuse liegt ein Boot aus einer alten Zeitung.“',
      '“There’s a boat made from an old newspaper by the lock.”',
    ],
  },
  {
    id: 'letter-garden',
    ...at(-3.16, 2.11, -84.84),
    after: 'sluice',
    past: [
      '„Wenn der Garten fertig ist, pflanzen wir hier Zitronen.“',
      '“When the garden’s ready, we’ll plant lemons here.”',
    ],
    future: [
      '„Limonade gibt’s unten am Steg. Bring ein Glas mit.“',
      '“Lemonade down on the landing. Bring a glass.”',
    ],
  },
  {
    id: 'letter-dial',
    ...at(-5.22, 5.08, -103.7),
    after: 'light',
    past: [
      '„Heute Abend zähle ich alle Sterne über Velora.“',
      '“Tonight I’ll count every star over Velora.”',
    ],
    future: ['„Ich zähle immer noch.“', '“Still counting.”'],
  },
]
