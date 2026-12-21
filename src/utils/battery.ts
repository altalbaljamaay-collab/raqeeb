/** قراءة حالة البطارية ودعم وضع توفير الطاقة لهواتف الكاميرات القديمة */
export interface BatterySnapshot {
  supported: boolean;
  levelPct: number;
  charging: boolean;
  lowBattery: boolean;
}

export async function readBatteryStatus(): Promise<BatterySnapshot> {
  const nav = navigator as unknown as {
    getBattery?: () => Promise<{ level: number; charging: boolean }>;
  };
  if (typeof nav === 'undefined' || !nav.getBattery) {
    return { supported: false, levelPct: 100, charging: true, lowBattery: false };
  }
  try {
    const bat = await nav.getBattery();
    const levelPct = Math.round(bat.level * 100);
    return {
      supported: true,
      levelPct,
      charging: bat.charging,
      lowBattery: !bat.charging && levelPct <= 25,
    };
  } catch {
    return { supported: false, levelPct: 100, charging: true, lowBattery: false };
  }
}
