export enum DeviceCapability {
  Smoke = 'smoke',
  CarbonMonoxide = 'co',
  Temperature = 'temperature',
  Humidity = 'humidity',
  WaterLeak = 'water_leak',
}

const MODEL_CAPABILITIES: Record<string, DeviceCapability[]> = {
  // Combination smoke + CO detectors (COMBI)
  'SC01-MN': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'SC01-MR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'SC06-WX': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'SC07-MR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'SC07-WX': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'SC07-iA': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'CB0Z-3S': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0A-MR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0A-iR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0H-MR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0H-iR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0J-iA': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0P-MR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0S-iA': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0T-iA': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0V-iA': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP0W-iA': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],
  'XP02S-MR': [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide],

  // CO-only detectors
  'XC0C-iA': [DeviceCapability.CarbonMonoxide],
  'XC0C-iR': [DeviceCapability.CarbonMonoxide],
  'XC0C-MR': [DeviceCapability.CarbonMonoxide],
  'XC0M-iR': [DeviceCapability.CarbonMonoxide],
  'XC01-M':  [DeviceCapability.CarbonMonoxide],
  'XC04-WX': [DeviceCapability.CarbonMonoxide],

  // Temperature + humidity sensors
  'STH51': [DeviceCapability.Temperature, DeviceCapability.Humidity],

  // Water leak detectors
  'SWS0A': [DeviceCapability.WaterLeak],

  // Smoke-only detectors
  'SD11-MR':  [DeviceCapability.Smoke],
  'SD19-MN':  [DeviceCapability.Smoke],
  'SK0Z-3S':  [DeviceCapability.Smoke],
  'XS01-M':   [DeviceCapability.Smoke],
  'XS01-WX':  [DeviceCapability.Smoke],
  'XS03-iWX': [DeviceCapability.Smoke],
  'XS03-WX':  [DeviceCapability.Smoke],
  'XS0B-iR':  [DeviceCapability.Smoke],
  'XS0B-MR':  [DeviceCapability.Smoke],
  'XS0D-MR':  [DeviceCapability.Smoke],
  'XS0E-iR':  [DeviceCapability.Smoke],
  'XS0F-PMA': [DeviceCapability.Smoke],
  'XS0R-iA':  [DeviceCapability.Smoke],
  'XS0X-MN':  [DeviceCapability.Smoke],
  'XS0AA-iA': [DeviceCapability.Smoke],
  'XS0AB-iA': [DeviceCapability.Smoke],
};

export function detectCapabilities(model: string): DeviceCapability[] {
  for (const [prefix, caps] of Object.entries(MODEL_CAPABILITIES)) {
    if (model.startsWith(prefix)) {
      return caps;
    }
  }
  return [DeviceCapability.Smoke, DeviceCapability.CarbonMonoxide];
}
