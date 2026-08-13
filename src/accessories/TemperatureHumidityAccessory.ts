import { Service, PlatformAccessory } from 'homebridge';
import { XSenseHomebridgePlatform } from '../platform';
import { DeviceInfo } from '../api/types';

export class TemperatureHumidityAccessory {
  private temperatureService: Service;
  private humidityService: Service;
  private batteryService: Service;

  private state = {
    temperature: 0,
    humidity: 0,
    batteryLevel: 100,
    statusLowBattery: this.platform.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL,
  };

  constructor(
    private readonly platform: XSenseHomebridgePlatform,
    public readonly accessory: PlatformAccessory<DeviceInfo>,
  ) {
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'X-Sense')
      .setCharacteristic(this.platform.Characteristic.Model, accessory.context.device_model)
      .setCharacteristic(this.platform.Characteristic.SerialNumber, accessory.context.device_id);

    this.temperatureService = this.accessory.getService(this.platform.Service.TemperatureSensor)
      || this.accessory.addService(this.platform.Service.TemperatureSensor);
    this.temperatureService.setCharacteristic(this.platform.Characteristic.Name, accessory.context.device_name);
    this.temperatureService.getCharacteristic(this.platform.Characteristic.CurrentTemperature)
      .onGet(() => this.state.temperature);

    this.humidityService = this.accessory.getService(this.platform.Service.HumiditySensor)
      || this.accessory.addService(this.platform.Service.HumiditySensor);
    this.humidityService.getCharacteristic(this.platform.Characteristic.CurrentRelativeHumidity)
      .onGet(() => this.state.humidity);

    this.batteryService = this.accessory.getService(this.platform.Service.Battery)
      || this.accessory.addService(this.platform.Service.Battery);
    this.batteryService.getCharacteristic(this.platform.Characteristic.BatteryLevel)
      .onGet(() => this.state.batteryLevel);
    this.batteryService.getCharacteristic(this.platform.Characteristic.StatusLowBattery)
      .onGet(() => this.state.statusLowBattery);
    this.batteryService.setCharacteristic(this.platform.Characteristic.BatteryLevel, this.state.batteryLevel);
    this.batteryService.setCharacteristic(this.platform.Characteristic.StatusLowBattery, this.state.statusLowBattery);

    this.updateFromDeviceInfo(accessory.context);
  }

  public updateFromDeviceInfo(device: DeviceInfo): void {
    this.platform.logDebug(`[${this.accessory.displayName}] Initial status:`, JSON.stringify(device.status));
    const s: any = device.status as any;
    this.updateReadings(
      s.temperature ?? s.temp ?? s.b,
      s.humidity ?? s.hum ?? s.c,
      (device as any).batInfo ?? s.battery ?? s.batInfo ?? s.batteryLevel ?? s.battery_level ?? s.batteryPercentage ?? s.battery_percentage,
    );
  }

  public updateFromShadow(shadow: any): void {
    this.platform.logDebug(`[${this.accessory.displayName}] Shadow payload:`, JSON.stringify(shadow));
    // X-Sense encodes temp/humidity as single-letter keys (b, c) inside a nested `status` object.
    // Fall back to the root shadow object if status is absent (flat format).
    const s: any = shadow.status ?? shadow;
    this.updateReadings(
      s.temperature ?? s.temp ?? s.b,
      s.humidity ?? s.hum ?? s.c,
      shadow.batInfo ?? shadow.battery ?? shadow.batteryLevel ?? shadow.battery_level ?? shadow.batteryPercentage ?? shadow.battery_percentage,
    );
  }

  public updateFromEvent(_event: any): void {
    return;
  }

  private updateReadings(temperature?: number, humidity?: number, battery?: number): void {
    if (typeof temperature === 'number' && Number.isFinite(temperature)) {
      this.state.temperature = temperature;
      this.temperatureService.updateCharacteristic(this.platform.Characteristic.CurrentTemperature, temperature);
      this.platform.log.debug(`[${this.accessory.displayName}] Temperature updated to ${temperature}°C`);
    }

    if (typeof humidity === 'number' && Number.isFinite(humidity)) {
      const clamped = Math.min(100, Math.max(0, humidity));
      this.state.humidity = clamped;
      this.humidityService.updateCharacteristic(this.platform.Characteristic.CurrentRelativeHumidity, clamped);
      this.platform.log.debug(`[${this.accessory.displayName}] Humidity updated to ${clamped}%`);
    }

    if (typeof battery === 'number' && Number.isFinite(battery)) {
      const clamped = Math.min(100, Math.max(0, battery));
      const lowBattery = clamped <= 20
        ? this.platform.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW
        : this.platform.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL;

      if (this.state.batteryLevel !== clamped) {
        this.state.batteryLevel = clamped;
        this.batteryService.updateCharacteristic(this.platform.Characteristic.BatteryLevel, clamped);
        this.platform.log.debug(`[${this.accessory.displayName}] Battery level updated to ${clamped}%`);
      }

      if (this.state.statusLowBattery !== lowBattery) {
        this.state.statusLowBattery = lowBattery;
        this.batteryService.updateCharacteristic(this.platform.Characteristic.StatusLowBattery, lowBattery);
        this.platform.log.info(`[${this.accessory.displayName}] Low battery status changed to: ${lowBattery === 1 ? 'LOW' : 'NORMAL'}`);
      }
    }
  }
}
