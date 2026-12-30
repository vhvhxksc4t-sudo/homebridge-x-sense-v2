import { Service, PlatformAccessory } from 'homebridge';
import { XSenseHomebridgePlatform } from '../platform';
import { DeviceInfo } from '../api/types';

export class WaterLeakSensorAccessory {
  private leakService: Service;
  private batteryService: Service;

  private state = {
    leakDetected: this.platform.Characteristic.LeakDetected.LEAK_NOT_DETECTED,
    batteryLevel: 100,
    statusLowBattery:
      this.platform.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL,
  };

  constructor(
    private readonly platform: XSenseHomebridgePlatform,
    public readonly accessory: PlatformAccessory<DeviceInfo>,
  ) {
    /*
     * Accessory information
     */
    this.accessory
      .getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(
        this.platform.Characteristic.Manufacturer,
        'X-Sense',
      )
      .setCharacteristic(
        this.platform.Characteristic.Model,
        accessory.context.device_model,
      )
      .setCharacteristic(
        this.platform.Characteristic.SerialNumber,
        accessory.context.device_id,
      );

    /*
     * Remove incorrectly cached smoke/CO services
     */
    const smokeService = this.accessory.getService(
      this.platform.Service.SmokeSensor,
    );

    if (smokeService) {
      this.accessory.removeService(smokeService);
    }

    const coService = this.accessory.getService(
      this.platform.Service.CarbonMonoxideSensor,
    );

    if (coService) {
      this.accessory.removeService(coService);
    }

    /*
     * Water leak service
     */
    this.leakService =
      this.accessory.getService(this.platform.Service.LeakSensor) ||
      this.accessory.addService(this.platform.Service.LeakSensor);

    this.leakService.setCharacteristic(
      this.platform.Characteristic.Name,
      accessory.context.device_name,
    );

    this.leakService
      .getCharacteristic(this.platform.Characteristic.LeakDetected)
      .onGet(() => this.state.leakDetected);

    /*
     * Battery service
     */
    this.batteryService =
      this.accessory.getService(this.platform.Service.Battery) ||
      this.accessory.addService(this.platform.Service.Battery);

    this.batteryService
      .getCharacteristic(this.platform.Characteristic.BatteryLevel)
      .onGet(() => this.state.batteryLevel);

    this.batteryService
      .getCharacteristic(this.platform.Characteristic.StatusLowBattery)
      .onGet(() => this.state.statusLowBattery);

    this.batteryService.setCharacteristic(
      this.platform.Characteristic.BatteryLevel,
      this.state.batteryLevel,
    );

    this.batteryService.setCharacteristic(
      this.platform.Characteristic.StatusLowBattery,
      this.state.statusLowBattery,
    );

    this.updateFromDeviceInfo(accessory.context);
  }

  /*
   * Initial API status and periodic polling
   */
  public updateFromDeviceInfo(device: DeviceInfo): void {
    this.platform.logDebug(
      `[${this.accessory.displayName}] Water leak initial status:`,
      JSON.stringify(device.status),
    );

    const status: any = device.status;

    if (!status) {
      return;
    }

    const battery =
      status.battery ??
      status.batteryLevel ??
      status.battery_level ??
      status.batteryPercentage ??
      status.battery_percentage;

    this.updateBattery(battery);

    if (status.alarmStatus !== undefined) {
      this.updateLeakStatus(status.alarmStatus);
    }
  }

  /*
   * MQTT shadow updates
   *
   * SBS50 mainpage:
   *
   * {
   *   type: "SWS0A",
   *   status: {
   *     alarmStatus: "1"
   *   }
   * }
   *
   * SBS50 extendalarm:
   *
   * {
   *   status: {
   *     alarmStatus: "1"
   *   }
   * }
   */
  public updateFromShadow(shadow: any): void {
    this.platform.logDebug(
      `[${this.accessory.displayName}] Water leak shadow payload:`,
      JSON.stringify(shadow),
    );

    if (!shadow || typeof shadow !== 'object') {
      return;
    }

    const battery =
      shadow.battery ??
      shadow.batteryLevel ??
      shadow.battery_level ??
      shadow.batteryPercentage ??
      shadow.battery_percentage;

    if (battery !== undefined) {
      this.updateBattery(battery);
    }

    if (shadow.status?.alarmStatus !== undefined) {
      this.updateLeakStatus(shadow.status.alarmStatus);
    }
  }

  /*
   * MQTT event updates
   *
   * The current SWS0A implementation uses SBS50
   * shadow messages for leak detection.
   *
   * Keep this method for compatibility with platform.ts.
   */
  public updateFromEvent(event: any): void {
    this.platform.logDebug(
      `[${this.accessory.displayName}] Water leak event payload:`,
      JSON.stringify(event),
    );
  }

  /*
   * Update HomeKit leak detection characteristic
   *
   * "1" = Water detected
   * "0" = Water cleared
   *
   * Unknown values are ignored.
   */
  private updateLeakStatus(alarmStatus: unknown): void {
    const value = String(alarmStatus);

    if (value !== '0' && value !== '1') {
      this.platform.log.warn(
        `[${this.accessory.displayName}] Unknown water leak alarm status: ${value}`,
      );
      return;
    }

    const detected =
      value === '1'
        ? this.platform.Characteristic.LeakDetected.LEAK_DETECTED
        : this.platform.Characteristic.LeakDetected.LEAK_NOT_DETECTED;

    if (this.state.leakDetected !== detected) {
      this.state.leakDetected = detected;

      this.leakService.updateCharacteristic(
        this.platform.Characteristic.LeakDetected,
        detected,
      );

      this.platform.log.info(
        `[${this.accessory.displayName}] Water leak ${
          detected ===
          this.platform.Characteristic.LeakDetected.LEAK_DETECTED
            ? 'DETECTED'
            : 'CLEARED'
        }`,
      );
    }
  }

  /*
   * Battery handling
   */
  private updateBattery(level?: number): void {
    if (typeof level !== 'number' || !Number.isFinite(level)) {
      this.platform.log.debug(
        `[${this.accessory.displayName}] Ignoring invalid battery level: ${level}`,
      );
      return;
    }

    const clamped = Math.min(100, Math.max(0, level));

    const lowBattery =
      clamped <= 20
        ? this.platform.Characteristic.StatusLowBattery.BATTERY_LEVEL_LOW
        : this.platform.Characteristic.StatusLowBattery.BATTERY_LEVEL_NORMAL;

    if (this.state.batteryLevel !== clamped) {
      this.state.batteryLevel = clamped;

      this.batteryService.updateCharacteristic(
        this.platform.Characteristic.BatteryLevel,
        clamped,
      );

      this.platform.log.debug(
        `[${this.accessory.displayName}] Battery level updated to ${clamped}%`,
      );
    }

    if (this.state.statusLowBattery !== lowBattery) {
      this.state.statusLowBattery = lowBattery;

      this.batteryService.updateCharacteristic(
        this.platform.Characteristic.StatusLowBattery,
        lowBattery,
      );

      this.platform.log.info(
        `[${this.accessory.displayName}] Low battery status changed to: ${
          lowBattery === 1 ? 'LOW' : 'NORMAL'
        }`,
      );
    }
  }
}

