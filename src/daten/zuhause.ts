// ═══ Version 303: „Zu Hause“ im Steckbrief: aufbewahren und aufbacken ═══
// Brot und Brötchen wie in der Hinkel-Mappe (Fragen 46 bis 49): Brotdose mit Luftlöchern, nicht in den Kühlschrank,
// scheibenweise einfrieren, zum Aufbacken befeuchten und 10 bis 15 Minuten bei 100 °C. Der Rest sind allgemeine Tipps.
export type Zuhause = { aufbewahren: string; aufbacken?: string };

const AUFBACKEN = 'Leicht mit Wasser befeuchten und bei 100 °C für 10 bis 15 Minuten in den Ofen.';
const BROT: Zuhause = { aufbewahren: 'Bei Raumtemperatur in einer Brotdose mit Luftlöchern, nicht im Kühlschrank. Zum Einfrieren in Scheiben schneiden und luftdicht verpacken.', aufbacken: AUFBACKEN };
const BROETCHEN: Zuhause = { aufbewahren: 'Am besten am selben Tag essen. Was übrig bleibt, frisch und luftdicht verpackt einfrieren.', aufbacken: AUFBACKEN };
const STUTEN: Zuhause = { aufbewahren: 'Bei Raumtemperatur gut eingepackt, nicht im Kühlschrank. In Scheiben lässt er sich gut einfrieren.', aufbacken: 'Einzelne Scheiben schmecken kurz getoastet wieder wie frisch.' };
const HEFE_SUESS: Zuhause = { aufbewahren: 'Am besten am selben Tag essen, bei Raumtemperatur in der Papiertüte.' };
const CROISSANT: Zuhause = { aufbewahren: 'Am besten am selben Tag essen, in der Papiertüte und nicht im Kühlschrank.', aufbacken: 'Ein paar Minuten im warmen Ofen, dann blättert es wieder. Nicht in die Mikrowelle, davon wird es weich.' };
const GEFUELLT: Zuhause = { aufbewahren: 'Wegen der Füllung in den Kühlschrank stellen und am selben Tag essen.' };
const HERZHAFT: Zuhause = { aufbewahren: 'Am besten gleich essen. Sonst in den Kühlschrank stellen und am selben Tag essen.', aufbacken: 'Ein paar Minuten im heißen Ofen erwärmen.' };
const KUCHEN: Zuhause = { aufbewahren: 'Gut abgedeckt an einem kühlen Ort, am besten in ein bis zwei Tagen essen.' };
const DOSE: Zuhause = { aufbewahren: 'Kühl und trocken in einer gut schließenden Dose, Sorten getrennt.' };
const PRINTEN: Zuhause = { aufbewahren: 'Kühl und trocken in einer gut schließenden Dose. Werden sie zu hart, ein Stück Apfel für ein bis zwei Tage dazulegen.' };
const STOLLEN: Zuhause = { aufbewahren: 'Gut eingepackt an einem kühlen, trockenen Ort. So bleibt er lange saftig.' };
const TROCKEN: Zuhause = { aufbewahren: 'Trocken und gut verschlossen. Es gilt das Datum auf der Packung.' };

const EINZELN: Record<string, Zuhause> = {
  'Toastbrot': { ...BROT, aufbacken: 'Scheiben einfach toasten, auch direkt aus dem Gefrierfach.' },
  'Abendschnitte': { ...BROT, aufbacken: 'Scheiben kurz toasten, dann werden die Kerne schön knusprig.' },
  'Puddingbrezel': GEFUELLT, 'Quarkschnecke mit Himbeeren': GEFUELLT, 'Tigertatze': GEFUELLT,
  'Butter-Croissant': CROISSANT, 'Marzipan-Croissant': CROISSANT, 'Schoko-Croissant': { aufbewahren: CROISSANT.aufbewahren },
  'Christstollen': STOLLEN, 'Mini-Stollen': STOLLEN, 'Stollen-Konfekt': STOLLEN,
};
const GRUPPE: Record<string, Zuhause> = {
  'Brot': BROT, 'Brötchen': BROETCHEN, 'Stuten & Brioche': STUTEN, 'Saisongebäck': STUTEN, 'Feingebäck': HEFE_SUESS, 'Herzhafte Snacks': HERZHAFT,
  'Kuchen': KUCHEN, 'Kleingebäck': DOSE, 'Weihnachtsgebäck': DOSE, 'Backmischung': TROCKEN, 'Sonstiges': TROCKEN,
};
// Kleingebäck, das frisch gegessen wird und nicht in die Keksdose gehört
const FRISCH = ['Muzenmandeln', 'Prasselkuchen', 'Walnusshaube', 'Düsselhappen', 'Hüftgold', 'Wölkchen'];

export function zuhauseTipp(name: string, gruppe: string): Zuhause | null {
  if (EINZELN[name]) return EINZELN[name];
  if (/printe/i.test(name)) return PRINTEN;
  if (FRISCH.includes(name)) return { aufbewahren: 'Kühl und trocken lagern und am besten in ein bis zwei Tagen essen.' };
  return GRUPPE[gruppe] || null;
}
