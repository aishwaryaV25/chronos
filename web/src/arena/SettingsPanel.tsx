import { LIMITS } from '../bot';
import type { Settings } from '../engine/chronos.js';

const SLIDERS = [
  { key: 'distance', label: 'Distance from the fair price', unit: 'ticks' },
  { key: 'push', label: 'Push to sell off what you hold', unit: '' },
  { key: 'follow', label: 'Follow recent buying and selling', unit: '' },
  { key: 'size', label: 'Shares per order', unit: '' },
] as const;
/** `free` lists the settings a mission lets you change. Without it, all of them are there. */
type Props = { settings: Settings; onChange: (s: Settings) => void; free?: (keyof Settings)[] };
export function SettingsPanel({ settings, onChange, free }: Props) {
  return (
    <fieldset>
      <legend className="hidden">Your bot</legend>
      {SLIDERS.filter((s) => !free || free.includes(s.key)).map(({ key, label, unit }) => {
        const text = settings[key] ? `${settings[key]} ${unit}`.trim() : 'Off';
        return (
          <label key={key}>
            <span>{label} <b>{text}</b></span>
            <input type="range" {...LIMITS[key]} value={settings[key]} aria-valuetext={text}
              onChange={(e) => onChange({ ...settings, [key]: Number(e.target.value) })} />
          </label>
        );
      })}
      {(!free || free.includes('hold_place')) && <label className="check">
        <input type="checkbox" checked={settings.hold_place}
          onChange={(e) => onChange({ ...settings, hold_place: e.target.checked })} />
        Hold your place in the queue
      </label>}
    </fieldset>
  );
}
