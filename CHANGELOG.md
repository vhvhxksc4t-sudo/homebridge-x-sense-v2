## [0.26.5](https://github.com/vhvhxksc4t-sudo/homebridge-x-sense-v2/compare/v0.26.4...v0.26.5) (2026-08-13)

### Bug Fixes

* **STH51:** Temperature and humidity readings were stuck at 0°C / 0% even though the Humistat appeared correctly in HomeKit. X-Sense encodes temperature and humidity using compact single-letter field names (`b` and `c` respectively) inside a nested `status` object in the device shadow — the plugin was only checking for human-readable field names and silently ignoring the actual data. This release adds support for both the single-letter format and the named format, so readings will update correctly from the device's MQTT shadow payload.

---

## [0.26.4](https://github.com/vhvhxksc4t-sudo/homebridge-x-sense-v2/compare/v0.26.3...v0.26.4) (2026-08-12)

### Features

* **debugMode:** add plugin-level debug logging toggle. When enabled in the plugin settings UI, detailed diagnostic output (raw API payloads, device model strings, MQTT messages, shadow updates) is written at INFO level — no Homebridge global debug mode or command-line flags required.
* **registration logs:** device model string is now always included in the startup log when registering or restoring accessories, e.g. `Restoring existing accessory from cache: Family Room (XP0A-MR)`.

---

## [0.26.3](https://github.com/vhvhxksc4t-sudo/homebridge-x-sense-v2/compare/v0.26.2...v0.26.3) (2026-08-06)

### Features

* **STH51:** add support for X-Sense STH51 temperature and humidity sensor. Appears in HomeKit as a Temperature Sensor and Humidity Sensor with battery level reporting.
* **shadow routing:** standalone Wi-Fi sensors (e.g. STH51) now receive real-time MQTT shadow updates. Previously, shadow messages for devices without a hub were silently dropped because the routing only handled hub-attached device arrays.

---

## [0.26.2](https://github.com/vhvhxksc4t-sudo/homebridge-x-sense-v2/compare/v0.26.1...v0.26.2) (2026-05-24)

### Bug Fixes

* **discovery:** standalone Wi-Fi and direct-connect sensors (e.g. XC04-WX, XP0A-iR) now appear in Homebridge. These devices expose themselves as their own station in the X-Sense API with no separate child devices; the previous logic only iterated child device lists and silently skipped them.
* **mqtt:** replace hardcoded `us-east-1` MQTT endpoint with the region-correct endpoint returned by the X-Sense API. Fixes real-time alarm notifications for accounts in non-US regions (e.g. UK).
* **capabilities:** add XP0A-iR (COMBI) and ~20 other models from the upstream HA entity map. Several smoke-only models were previously falling through to the COMBI fallback and getting an unnecessary CO sensor.

---

## [0.25.1](https://github.com/cropwell/homebridge-x-sense/compare/v0.25.0...v0.25.1) (2026-05-21)



# 0.25.0 (2026-05-21)


### Bug Fixes

* add missing capability for XS0D-MR model ([77ed466](https://github.com/cropwell/homebridge-x-sense/commit/77ed46626c401fdedea5c610fe3ff262737be2fb))
* cast device status in battery update ([e8a5c11](https://github.com/cropwell/homebridge-x-sense/commit/e8a5c11f90a150c2a40a63672b35c7e44da85701))
* update CI workflow to correctly handle release events and use NPM_TOKEN ([9e9f949](https://github.com/cropwell/homebridge-x-sense/commit/9e9f949adf92670d17d0bd7a7f51b16b4adc4311))
* Update constants for USER_POOL_ID and remove CLIENT_ID from XsenseApi ([114878c](https://github.com/cropwell/homebridge-x-sense/commit/114878c1ee8f0cb12665b10e11ceead78bb2aa72))
* update mqtt credential fields ([93c1c1d](https://github.com/cropwell/homebridge-x-sense/commit/93c1c1dafebe92456a120d724da3ad4e04aec9c5))
* Update XsenseApi class to ensure proper session validation and type definitions; enhance test configurations ([804ac70](https://github.com/cropwell/homebridge-x-sense/commit/804ac70b5b53c43dae108e0c02ec5326059a1594))


### Features

* add client id constant ([d45d768](https://github.com/cropwell/homebridge-x-sense/commit/d45d768e20de8fd285f37712062f48f1eeb1ce00))
* detect sensor capabilities ([7573998](https://github.com/cropwell/homebridge-x-sense/commit/75739983f8d660606faa07e08cc82339aa4ffb53))
* fetch cognito config dynamically ([a5a1523](https://github.com/cropwell/homebridge-x-sense/commit/a5a1523428dc1286ed3311711d862511a3b27d53))
* fetch IoT endpoint and sign MQTT headers ([49f97f6](https://github.com/cropwell/homebridge-x-sense/commit/49f97f6fc7dca826886de3673822447c85fbbd88))
* implement re-login mechanism on NotAuthorizedException in apiCall method ([3a87231](https://github.com/cropwell/homebridge-x-sense/commit/3a87231cf5cd9c9b8c878e3b95003838b8e1d1d1))
* Initialize X-Sense Homebridge Plugin with project scaffolding, TypeScript setup, and essential dependencies ([bbb34ed](https://github.com/cropwell/homebridge-x-sense/commit/bbb34ed7f48fa84fd75a4a66b8fedf38804efb26))
* sign MQTT websocket URL with SigV4 ([439b9cc](https://github.com/cropwell/homebridge-x-sense/commit/439b9cc5186e665553e652321547844bdbcf6173))
* switch API calls to /app with MAC ([d7cfe17](https://github.com/cropwell/homebridge-x-sense/commit/d7cfe1737a8c1140bd3e2f43565dffb15cef01ea))



# [0.24.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.243.0...v0.24.0) (2025-07-09)



# [0.243.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.23.0...v0.243.0) (2025-07-09)


### Features

* implement re-login mechanism on NotAuthorizedException in apiCall method ([3a87231](https://github.com/cropwell/homebridge-x-sense/commit/3a87231cf5cd9c9b8c878e3b95003838b8e1d1d1))



# [0.23.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.22.0...v0.23.0) (2025-07-07)



# [0.22.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.21.0...v0.22.0) (2025-07-07)



# [0.21.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.20.0...v0.21.0) (2025-07-07)



# [0.20.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.19.0...v0.20.0) (2025-07-07)


### Bug Fixes

* add missing capability for XS0D-MR model ([77ed466](https://github.com/cropwell/homebridge-x-sense/commit/77ed46626c401fdedea5c610fe3ff262737be2fb))



# [0.19.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.18.0...v0.19.0) (2025-07-06)



# [0.18.0](https://github.com/cropwell/homebridge-x-sense/compare/v0.17.0...v0.18.0) (2025-07-06)



# Changelog
