# Homebridge X-Sense

[![npm](https://img.shields.io/npm/v/homebridge-x-sense-v2.svg)](https://www.npmjs.com/package/homebridge-x-sense-v2) [![verified-by-homebridge](https://img.shields.io/badge/homebridge-verified-blueviolet?color=%23491F59&style=flat)](https://github.com/homebridge/homebridge/wiki/Verified-Plugins)

> **This package (`homebridge-x-sense-v2`) is a community fork updated for Node.js 18+ with Homebridge 1.x/2.x support.**
> Original plugin: [`homebridge-x-sense`](https://www.npmjs.com/package/homebridge-x-sense) by cropwell.

This is a [Homebridge](https://homebridge.io) plugin for integrating X-Sense smoke, carbon monoxide, and environmental sensors into Apple HomeKit. It uses the same unofficial API as the Home Assistant integration to provide real-time status updates for your devices.

## Features

*   **Real-time Updates:** Uses a persistent MQTT connection for instant notifications of alarms and status changes.
*   **Device Support:** Exposes combination Smoke & CO alarms, smoke-only models, CO-only models, and temperature/humidity sensors with the correct HomeKit services. Covers hub-connected sensors (e.g. XS, XP-MR series), standalone Wi-Fi and direct-connect devices (e.g. XC04-WX, XP0A-iR), and environmental sensors (e.g. STH51).
*   **Rich Notifications:** Provides status for:
    *   Smoke Detected
    *   Carbon Monoxide Detected
    *   Temperature (°C)
    *   Relative Humidity (%)
    *   Battery Level
    *   Low Battery Warnings
*   **Automatic Discovery:** Automatically discovers all sensors linked to your X-Sense account.
*   **Resilient:** Automatically handles token refreshes and connection recovery.
*   **Secure Connection:** Temporary AWS credentials are used to sign the MQTT
    WebSocket URL via SigV4.

## Installation

1.  Install Homebridge using the [official instructions](https://github.com/homebridge/homebridge/wiki).
2.  Install this plugin using the Homebridge UI (search **homebridge-x-sense-v2**) or `npm install -g homebridge-x-sense-v2`.
3.  Configure the plugin using the Homebridge UI or by manually editing your `config.json` file.
4.  The plugin uses temporary AWS credentials from X-Sense to sign the MQTT
    WebSocket connection.

## Configuration

You can configure this plugin via the Homebridge UI. The available options are:

| Field             | Description                                                                                             | Required | Default |
| ----------------- | ------------------------------------------------------------------------------------------------------- | -------- | ------- |
| **Email**         | The email address for your X-Sense account.                                                             | Yes      |         |
| **Password**      | The password for your X-Sense account.                                                                  | Yes      |         |
| **Polling Interval** | The interval in minutes for how often to poll the API for device status as a fallback to real-time updates. | No       | `15`    |
| **Enable Debug Logging** | When enabled, detailed diagnostic information (device models, raw API payloads, MQTT messages, shadow updates) is written to the Homebridge log at INFO level. Enable this when troubleshooting device discovery issues and share the full log from startup. Turn it off again afterward — it is chatty. | No | `false` |

### Example `config.json`

```json
{
  "platform": "X-Sense",
  "username": "your-email@example.com",
  "password": "your-password",
  "pollingInterval": 15
}
```

## Migrating from homebridge-x-sense

If you have the original [`homebridge-x-sense`](https://www.npmjs.com/package/homebridge-x-sense) installed:

> **Before uninstalling the old plugin, note down your X-Sense email and password from its config.** Uninstalling a Homebridge plugin removes its config entry — credentials won't carry over automatically.

1. Note your `username` and `password` from the old plugin's config
2. Install `homebridge-x-sense-v2` via the Homebridge UI
3. Enter the same credentials in the new plugin's config
4. Verify all sensors are discovered and working
5. Uninstall `homebridge-x-sense`

Homebridge will automatically migrate cached accessories to the new plugin name on first start.

## Troubleshooting

*   **"Cognito authentication failed" Error:** This error almost always means your email or password is incorrect. Please double-check your credentials in the plugin configuration.
*   **Devices Not Appearing:**
    1.  Check the Homebridge logs for any errors during startup. Look for messages like "Discovered X devices" and "Registering standalone sensor station".
    2.  Ensure the devices are online and connected in the official X-Sense mobile app.
    3.  Try restarting Homebridge. If the device appeared in a previous Homebridge session but is now gone, clearing the accessory cache can help.
    4.  **Standalone Wi-Fi / direct-connect models** (model numbers ending in `-WX` or `-iR`, e.g. XC04-WX, XP0A-iR): these connect directly to the cloud without a base station. They are supported as of v0.26.2 — if you were on an earlier version, update and restart.
*   **Status Not Updating:** The plugin relies on a real-time MQTT connection. If you see "MQTT client error" or "MQTT client connection closed" in the logs, it may indicate a network issue between your Homebridge server and the X-Sense cloud. The plugin will attempt to reconnect automatically. The periodic polling will also serve as a backup to refresh the state. If you are outside the US, ensure you are on v0.26.2 or later — earlier versions used a hardcoded US MQTT endpoint that prevented real-time updates for non-US accounts.

## Acknowledgements

This plugin was inspired by the [ha-xsense-component_test](https://github.com/Jarnsen/ha-xsense-component_test) project and would not have been possible without the excellent work of [theosnel](https://github.com/theosnel) in decoding the X-Sense API in the [python-xsense](https://github.com/theosnel/python-xsense/tree/develop/xsense) project.

## Disclaimer

This plugin is not officially endorsed by or affiliated with X-Sense. It is a community-driven project that relies on an unofficial API. The API may change at any time, which could break this plugin. Use at your own risk.

## License

This project is licensed under the Apache-2.0 License. See the LICENSE file for details.
