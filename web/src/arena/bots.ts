/** Every seat at the table. Floor traders wore bright jackets and three-letter badges, so these do too. */
export const SEATS = [
  { name: 'Ordinary traders', badge: '', color: '#A9BFB4' },
  { name: 'You', badge: 'YOU', color: '#F6F7F0' },
  { name: 'Steady', badge: 'STD', color: '#4C9BEF' },
  { name: 'Stoikov', badge: 'STK', color: '#E8762F' },
  { name: 'Pressure', badge: 'PRS', color: '#16AE96' },
  { name: 'Patient', badge: 'PAT', color: '#A583F2' },
  { name: 'Racer', badge: 'RCR', color: '#F2557A' },
] as const;
export const seatOf = (name: string) => SEATS.find((s) => s.name === name) ?? SEATS[0];
export const NTH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];
/** +12, −8 or 0, with a real minus sign. */
export const signed = (n: number) => {
  const r = Math.round(n);
  return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r);
};
