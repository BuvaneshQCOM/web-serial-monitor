import { SerialConnection, LINE_ENDINGS } from './serial.js';

const unsupportedBanner = document.getElementById('unsupported-banner');
const selectPortBtn = document.getElementById('select-port-btn');
const portInfo = document.getElementById('port-info');
const connectBtn = document.getElementById('connect-btn');
const baudRateSelect = document.getElementById('baud-rate');
const baudRateCustom = document.getElementById('baud-rate-custom');
const dataBitsSelect = document.getElementById('data-bits');
const stopBitsSelect = document.getElementById('stop-bits');
const paritySelect = document.getElementById('parity');
const terminal = document.getElementById('terminal');
const terminalHint = document.getElementById('terminal-hint');
const localEchoCheckbox = document.getElementById('local-echo');
const lineEndingSelect = document.getElementById('line-ending');
const clearBtn = document.getElementById('clear-btn');
const downloadBtn = document.getElementById('download-btn');

const connection = new SerialConnection();
let logBuffer = '';
let lastEchoSpan = null;

function appendToTerminal(text) {
  logBuffer += text;
  terminal.appendChild(document.createTextNode(text));
  lastEchoSpan = null;
  terminal.scrollTop = terminal.scrollHeight;
}

function appendEcho(text) {
  logBuffer += text;
  const span = document.createElement('span');
  span.className = 'local-echo';
  span.textContent = text;
  terminal.appendChild(span);
  lastEchoSpan = span;
  terminal.scrollTop = terminal.scrollHeight;
}

function eraseLastEchoedChar() {
  if (!lastEchoSpan || !lastEchoSpan.textContent) return;
  lastEchoSpan.textContent = lastEchoSpan.textContent.slice(0, -1);
  logBuffer = logBuffer.slice(0, -1);
  if (!lastEchoSpan.textContent) {
    lastEchoSpan.remove();
    lastEchoSpan = null;
  }
}

function getBaudRate() {
  return baudRateSelect.value === 'custom'
    ? parseInt(baudRateCustom.value, 10)
    : parseInt(baudRateSelect.value, 10);
}

function setConnectedUI(isConnected) {
  connectBtn.textContent = isConnected ? 'Disconnect' : 'Connect';
  selectPortBtn.disabled = isConnected;
  baudRateSelect.disabled = isConnected;
  baudRateCustom.disabled = isConnected;
  dataBitsSelect.disabled = isConnected;
  stopBitsSelect.disabled = isConnected;
  paritySelect.disabled = isConnected;
  terminal.tabIndex = isConnected ? 0 : -1;
  terminalHint.textContent = isConnected
    ? 'Click here and start typing to send data to the device.'
    : 'Connect to a device to start typing here.';
}

async function handleDisconnect(err) {
  if (err) appendToTerminal(`\n[Connection lost: ${err.message}]\n`);
  await connection.disconnect();
  setConnectedUI(false);
}

async function sendRaw(text) {
  try {
    await connection.write(text);
  } catch (err) {
    appendToTerminal(`\n[Send failed: ${err.message}]\n`);
  }
}

baudRateSelect.addEventListener('change', () => {
  baudRateCustom.classList.toggle('hidden', baudRateSelect.value !== 'custom');
});

selectPortBtn.addEventListener('click', async () => {
  try {
    await connection.requestPort();
    const { usbVendorId, usbProductId } = connection.port.getInfo();
    portInfo.textContent =
      usbVendorId !== undefined
        ? `Vendor: 0x${usbVendorId.toString(16)} Product: 0x${usbProductId.toString(16)}`
        : 'Port selected';
    connectBtn.disabled = false;
  } catch (err) {
    portInfo.textContent = `Selection cancelled: ${err.message}`;
  }
});

connectBtn.addEventListener('click', async () => {
  if (connection.connected) {
    await handleDisconnect(null);
    return;
  }

  try {
    await connection.connect({
      baudRate: getBaudRate(),
      dataBits: parseInt(dataBitsSelect.value, 10),
      stopBits: parseInt(stopBitsSelect.value, 10),
      parity: paritySelect.value,
    });
    setConnectedUI(true);
    terminal.focus();
    connection.readLoop(appendToTerminal, handleDisconnect);
  } catch (err) {
    appendToTerminal(`\n[Connect failed: ${err.message}]\n`);
  }
});

terminal.addEventListener('keydown', (e) => {
  if (!connection.connected) return;

  // Printable single characters, e.g. letters, digits, punctuation, space.
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    sendRaw(e.key);
    if (localEchoCheckbox.checked) appendEcho(e.key);
    return;
  }

  if (e.key === 'Enter') {
    e.preventDefault();
    const ending = LINE_ENDINGS[lineEndingSelect.value] ?? '';
    sendRaw(ending || '\r');
    if (localEchoCheckbox.checked) appendEcho('\n');
    return;
  }

  if (e.key === 'Backspace') {
    e.preventDefault();
    sendRaw('\x7f');
    if (localEchoCheckbox.checked) eraseLastEchoedChar();
    return;
  }

  if (e.key === 'Tab') {
    e.preventDefault();
    sendRaw('\t');
    if (localEchoCheckbox.checked) appendEcho('\t');
    return;
  }

  // Ctrl+<letter> maps to the matching ASCII control code (Ctrl+C -> 0x03, etc).
  if (e.ctrlKey && !e.metaKey && !e.altKey && /^[a-zA-Z]$/.test(e.key)) {
    e.preventDefault();
    const code = e.key.toUpperCase().charCodeAt(0) - 64;
    sendRaw(String.fromCharCode(code));
  }
});

clearBtn.addEventListener('click', () => {
  terminal.textContent = '';
  logBuffer = '';
  lastEchoSpan = null;
});

downloadBtn.addEventListener('click', () => {
  const blob = new Blob([logBuffer], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  a.href = url;
  a.download = `serial-log-${timestamp}.txt`;
  a.click();
  URL.revokeObjectURL(url);
});

setConnectedUI(false);

if (!SerialConnection.isSupported()) {
  unsupportedBanner.classList.remove('hidden');
  selectPortBtn.disabled = true;
  connectBtn.disabled = true;
}
