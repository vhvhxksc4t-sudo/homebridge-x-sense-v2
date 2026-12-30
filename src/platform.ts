import {
  API,
  DynamicPlatformPlugin,
  Logger,
  PlatformAccessory,
  PlatformConfig,
  Service,
  Characteristic,
} from 'homebridge';

import { PLATFORM_NAME, PLUGIN_NAME } from './settings';
import { DeviceInfo } from './api/types';
import { XsenseApi } from './api/XsenseApi';

import { SmokeAndCOSensorAccessory } from './accessories/SmokeAndCOSensorAccessory';
import { SmokeSensorAccessory } from './accessories/SmokeSensorAccessory';
import { CarbonMonoxideSensorAccessory } from './accessories/CarbonMonoxideSensorAccessory';
import { TemperatureHumidityAccessory } from './accessories/TemperatureHumidityAccessory';
import { WaterLeakSensorAccessory } from './accessories/WaterLeakSensorAccessory';

import { detectCapabilities, DeviceCapability } from './deviceCapabilities';

type AccessoryHandler =
  | SmokeAndCOSensorAccessory
  | SmokeSensorAccessory
  | CarbonMonoxideSensorAccessory
  | TemperatureHumidityAccessory
  | WaterLeakSensorAccessory;

export class XSenseHomebridgePlatform implements DynamicPlatformPlugin {
  public readonly Service: typeof Service = this.api.hap.Service;
  public readonly Characteristic: typeof Characteristic = this.api.hap.Characteristic;

  public readonly accessories: PlatformAccessory[] = [];
  public readonly debugMode: boolean = !!this.config.debugMode;

  private xsenseApi?: XsenseApi;

  private readonly accessoryHandlers = new Map<string, AccessoryHandler>();

  // Maps station serial + child device serial to Homebridge accessory UUID.
  private readonly deviceSerialToUuid = new Map<string, string>();

  private pollingInterval?: NodeJS.Timeout;

  constructor(
    public readonly log: Logger,
    public readonly config: PlatformConfig,
    public readonly api: API,
  ) {
    this.log.debug('Finished initializing platform:', this.config.name);

    this.api.on('didFinishLaunching', async () => {
      this.log.debug('Executed didFinishLaunching callback');
      await this.discoverDevices();
    });

    this.api.on('shutdown', () => {
      this.log.info('Homebridge is shutting down, disconnecting from X-Sense.');

      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
      }

      this.xsenseApi?.disconnectMqtt();
    });
  }

  public logDebug(message: string, ...args: any[]): void {
    if (this.debugMode) {
      this.log.info(message, ...args);
    } else {
      this.log.debug(message, ...args);
    }
  }

  configureAccessory(accessory: PlatformAccessory): void {
    this.log.info('Loading accessory from cache:', accessory.displayName);
    this.accessories.push(accessory);
  }

  private createHandler(
    accessory: PlatformAccessory<DeviceInfo>,
    capabilities: DeviceCapability[],
  ): AccessoryHandler {
    const hasSmoke = capabilities.includes(DeviceCapability.Smoke);
    const hasCo = capabilities.includes(DeviceCapability.CarbonMonoxide);
    const hasTemp = capabilities.includes(DeviceCapability.Temperature);
    const hasHumidity = capabilities.includes(DeviceCapability.Humidity);
    const hasWaterLeak = capabilities.includes(DeviceCapability.WaterLeak);

    if (hasWaterLeak) {
      return new WaterLeakSensorAccessory(this, accessory);
    }

    if (hasTemp || hasHumidity) {
      return new TemperatureHumidityAccessory(this, accessory);
    }

    if (hasSmoke && hasCo) {
      return new SmokeAndCOSensorAccessory(this, accessory);
    }

    if (hasSmoke) {
      return new SmokeSensorAccessory(this, accessory);
    }

    if (hasCo) {
      return new CarbonMonoxideSensorAccessory(this, accessory);
    }

    return new SmokeAndCOSensorAccessory(this, accessory);
  }

  private async discoverDevices(): Promise<void> {
    if (!this.config.username || !this.config.password) {
      this.log.error(
        'Username or password not configured. Please check your Homebridge configuration.',
      );
      return;
    }

    this.xsenseApi = new XsenseApi(
      this.config.username,
      this.config.password,
      this.log,
      this.debugMode,
    );

    try {
      await this.xsenseApi.login();
      this.log.info('Successfully logged into X-Sense API.');

      const devices = await this.xsenseApi.getDeviceList();

      this.log.info(`Discovered ${devices.length} devices.`);

      const sensorDevices = devices;
      const cachedAccessories = [...this.accessories];

      this.log.info(
        `Found ${sensorDevices.length} sensor devices to register.`,
      );

      this.deviceSerialToUuid.clear();

      for (const device of sensorDevices) {
        const capabilities = detectCapabilities(device.device_model);

        device.capabilities = capabilities;

        const uuid = this.api.hap.uuid.generate(device.device_id);

        // Associate SBS50 child device serial numbers with accessory UUIDs.
        if (device.device_sn) {
          const key = `${device.station_sn}:${device.device_sn}`;

          this.deviceSerialToUuid.set(key, uuid);

          this.logDebug(
            `[MQTT] Device mapping: ${key} -> ${device.device_name}`,
          );
        }

        const existingAccessory = cachedAccessories.find(
          accessory => accessory.UUID === uuid,
        );

        if (existingAccessory) {
          this.log.info(
            `Restoring existing accessory from cache: ${device.device_name} (${device.device_model})`,
          );

          existingAccessory.context = device;

          const handler = this.createHandler(
            existingAccessory as PlatformAccessory<DeviceInfo>,
            capabilities,
          );

          this.accessoryHandlers.set(uuid, handler);

          this.api.updatePlatformAccessories([existingAccessory]);
        } else {
          this.log.info(
            `Registering new accessory: ${device.device_name} (${device.device_model})`,
          );

          const accessory = new this.api.platformAccessory<DeviceInfo>(
            device.device_name,
            uuid,
          );

          accessory.context = device;

          const handler = this.createHandler(accessory, capabilities);

          this.accessoryHandlers.set(uuid, handler);

          this.api.registerPlatformAccessories(
            PLUGIN_NAME,
            PLATFORM_NAME,
            [accessory],
          );

          this.accessories.push(accessory);
        }
      }

      const accessoriesToUnregister = cachedAccessories.filter(
        cached =>
          !sensorDevices.some(
            device =>
              this.api.hap.uuid.generate(device.device_id) === cached.UUID,
          ),
      );

      if (accessoriesToUnregister.length > 0) {
        this.log.info(
          'Unregistering stale accessories:',
          accessoriesToUnregister.map(accessory => accessory.displayName),
        );

        this.api.unregisterPlatformAccessories(
          PLUGIN_NAME,
          PLATFORM_NAME,
          accessoriesToUnregister,
        );

        for (const stale of accessoriesToUnregister) {
          this.accessoryHandlers.delete(stale.UUID);

          const index = this.accessories.findIndex(
            accessory => accessory.UUID === stale.UUID,
          );

          if (index !== -1) {
            this.accessories.splice(index, 1);
          }
        }
      }

      // Register the listener before connecting to MQTT.
      this.xsenseApi.on(
        'message',
        (topic: string, payload: any) => {
          this.handleMqttMessage(topic, payload);
        },
      );

      await this.xsenseApi.connectMqtt();

      const pollingMinutes = this.config.pollingInterval || 15;

      this.log.info(
        `Starting periodic polling every ${pollingMinutes} minutes.`,
      );

      this.pollingInterval = setInterval(
        () => this.refreshAllDevices(),
        pollingMinutes * 60 * 1000,
      );
    } catch (error) {
      this.log.error(
        'Failed to initialize X-Sense API client. Please check credentials and connectivity.',
        error,
      );
    }
  }

  private async refreshAllDevices(): Promise<void> {
    this.log.info('Polling for device status updates...');

    if (!this.xsenseApi) {
      this.log.warn('API client not available, skipping poll.');
      return;
    }

    try {
      const devices = await this.xsenseApi.getDeviceList();

      this.log.debug(`Poll found ${devices.length} devices.`);

      for (const device of devices) {
        const uuid = this.api.hap.uuid.generate(device.device_id);

        const handler = this.accessoryHandlers.get(uuid);

        if (handler) {
          handler.updateFromDeviceInfo(device);
        }
      }
    } catch (error) {
      this.log.error('Error during periodic device refresh:', error);
    }
  }

  private getWaterLeakHandler(
    stationSn: string,
    deviceSn: string,
  ): WaterLeakSensorAccessory | undefined {
    const key = `${stationSn}:${deviceSn}`;

    const uuid = this.deviceSerialToUuid.get(key);

    if (!uuid) {
      this.logDebug(
        `[MQTT] No accessory mapping for water sensor ${key}`,
      );
      return undefined;
    }

    const handler = this.accessoryHandlers.get(uuid);

    if (handler instanceof WaterLeakSensorAccessory) {
      return handler;
    }

    return undefined;
  }

  private handleMqttMessage(topic: string, payload: any): void {
    this.logDebug(
      `Received real-time update on ${topic}:`,
      JSON.stringify(payload),
    );

    /*
     * SBS50 mainpage shadow
     *
     * Example:
     *
     * reported.devs["00000008"] = {
     *   type: "SWS0A",
     *   status: {
     *     alarmStatus: "1"
     *   }
     * }
     */

    if (topic.includes('/shadow/name/2nd_mainpage/update')) {
      const reported = payload.state?.reported;

      const stationSn = reported?.stationSN;

      const devs = reported?.devs;

      if (stationSn && devs && typeof devs === 'object') {
        for (const [deviceSn, deviceState] of Object.entries(devs)) {
          const state = deviceState as any;

          if (state?.type !== 'SWS0A') {
            continue;
          }

          const handler = this.getWaterLeakHandler(
            String(stationSn),
            deviceSn,
          );

          if (handler) {
            handler.updateFromShadow(state);
          }
        }
      }

      return;
    }

    /*
     * SBS50 extended alarm shadow
     *
     * Example:
     *
     * reported.alarmList = [
     *   {
     *     type: "SWS0A",
     *     stationSN: "12345678",
     *     deviceSN: "00000008",
     *     isAlarm: "1"
     *   }
     * ]
     */

    if (topic.includes('/shadow/name/2nd_extendalarm/update')) {
      const alarmList = payload.state?.reported?.alarmList;

      if (Array.isArray(alarmList)) {
        for (const alarm of alarmList) {
          if (alarm?.type !== 'SWS0A') {
            continue;
          }

          if (!alarm.stationSN || !alarm.deviceSN) {
            continue;
          }

          const handler = this.getWaterLeakHandler(
            String(alarm.stationSN),
            String(alarm.deviceSN),
          );

          if (handler) {
            handler.updateFromShadow({
              status: {
                alarmStatus: alarm.isAlarm,
              },
            });
          }
        }
      }

      return;
    }

    /*
     * Existing MQTT shadow handling
     */

    if (topic.includes('shadow/update')) {
      const reported = payload.state?.reported;

      const devices = reported?.devices;

      if (devices && Array.isArray(devices)) {
        // Hub-connected sensors.
        for (const deviceState of devices) {
          if (deviceState.deviceId) {
            const uuid = this.api.hap.uuid.generate(
              deviceState.deviceId,
            );

            const handler = this.accessoryHandlers.get(uuid);

            handler?.updateFromShadow(deviceState);
          }
        }
      } else if (reported) {
        // Standalone sensors.
        const stationSn = topic.split('/')[2];

        if (stationSn) {
          const uuid = this.api.hap.uuid.generate(stationSn);

          const handler = this.accessoryHandlers.get(uuid);

          handler?.updateFromShadow(reported);
        }
      }
    } else if (topic.includes('@xsense/events')) {
      /*
       * Existing alarm event handling.
       */

      if (payload.devId) {
        const uuid = this.api.hap.uuid.generate(payload.devId);

        const handler = this.accessoryHandlers.get(uuid);

        handler?.updateFromEvent(payload);
      }
    }
  }
}
