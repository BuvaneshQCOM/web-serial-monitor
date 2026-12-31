# Web-Based Serial Monitor

A browser-based serial/COM port monitor built on the [Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API). Pick a port, set baud rate / data bits / stop bits / parity, and interact with the connected device through a direct PuTTY/MobaXterm-style terminal — all client-side, no backend, no install.

**Live demo:** https://buvaneshqcom.github.io/web-serial-monitor/

## Features

* Select any serial/COM port exposed to the browser and connect/disconnect
* Configure baud rate, data bits, stop bits, and parity
* A direct, interactive terminal — click in and type; keystrokes are sent to the device immediately (byte-by-byte), not line-buffered
* A local echo toggle, since most serial devices don't echo back what you type
* Download the session log as a `.txt` file

## Running it locally

```
git clone https://github.com/BuvaneshQCOM/web-serial-monitor.git
cd web-serial-monitor
npm install
npm run dev
```

Open `http://localhost:5173` in a Chromium-based browser (Edge or Chrome — Web Serial isn't implemented in Firefox or Safari). The Web Serial API requires a secure context (`https://` or `http://localhost`); opening `index.html` directly via `file://` won't work.

## Troubleshooting

**`Connect failed: Failed to execute 'open' on 'SerialPort': Failed to open serial port.`**

A serial port can only be held open by one program at a time. This error means something else already has it open — PuTTY, MobaXterm, Arduino IDE, another browser tab running this app, etc. Close the port in the other program and try connecting again.

## Architecture

* `js/serial.js` — the only file that touches `navigator.serial` directly
* `js/main.js` — UI logic and DOM wiring
* `index.html` / `css/style.css` — layout and styling, no external dependencies
