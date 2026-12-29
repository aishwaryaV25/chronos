import type { Settings } from './engine/chronos.js';
export const LESSONS: { bot: string; idea: string; catch: string; settings: Partial<Settings> }[] = [
  { bot: 'Steady', idea: 'Buy a little below the fair price, sell a little above, and earn the gap.',
    catch: 'If everyone sells to you, you end up holding a lot. Then one price drop hurts.',
    settings: { distance: 3 } },
  { bot: 'Stoikov', idea: 'Move both prices down when you hold too much, so people buy from you.',
    catch: 'Move too far and you sell too cheaply. A sudden jump still hurts.',
    settings: { push: 4 } },
  { bot: 'Pressure', idea: 'When most recent traders were buying, the price often rises next.',
    catch: 'Sometimes a burst of buying means nothing at all.',
    settings: { distance: 3, push: 2, follow: 2 } },
  { bot: 'Patient', idea: 'At the same price, the first in the queue trades first. Do not lose your place.',
    catch: 'An order left too long has an old price, and fast bots love old prices.',
    settings: { distance: 3, push: 2, hold_place: true } },
  { bot: 'Racer', idea: 'When the price jumps, trade at the old prices before their owners move them.',
    catch: 'In a calm market there is nothing to take. Quote further away to make its life harder.',
    settings: { distance: 4, push: 4 } },
];
