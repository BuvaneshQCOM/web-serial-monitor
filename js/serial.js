export const LINE_ENDINGS = {
  none: '',
  lf: '\n',
  cr: '\r',
  crlf: '\r\n',
};

export class SerialConnection {
  static isSupported() {
    return 'serial' in navigator;
  }

  constructor() {
    this.port = null;
    this.reader = null;
    this.readableClosed = null;
    this.writer = null;
    this.writableClosed = null;
    this.connected = false;
  }

  async requestPort() {
    this.port = await navigator.serial.requestPort();
    return this.port;
  }

  async connect({ baudRate, dataBits, stopBits, parity }) {
    if (!this.port) throw new Error('No port selected');
    await this.port.open({ baudRate, dataBits, stopBits, parity });

    const textDecoder = new TextDecoderStream();
    this.readableClosed = this.port.readable.pipeTo(textDecoder.writable);
    this.reader = textDecoder.readable.getReader();

    const textEncoder = new TextEncoderStream();
    this.writableClosed = textEncoder.readable.pipeTo(this.port.writable);
    this.writer = textEncoder.writable.getWriter();

    this.connected = true;
  }

  async readLoop(onData, onDisconnect) {
    try {
      while (this.connected) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) onData(value);
      }
    } catch (err) {
      if (this.connected) onDisconnect(err);
    }
  }

  async write(text) {
    if (!this.writer) throw new Error('Not connected');
    await this.writer.write(text);
  }

  async disconnect() {
    this.connected = false;

    if (this.reader) {
      try {
        await this.reader.cancel();
      } catch {
        // reader already closed/errored
      }
      try {
        await this.readableClosed;
      } catch {
        // stream pipe already closed/errored
      }
      this.reader = null;
    }

    if (this.writer) {
      try {
        await this.writer.close();
      } catch {
        // writer already closed/errored
      }
      try {
        await this.writableClosed;
      } catch {
        // stream pipe already closed/errored
      }
      this.writer = null;
    }

    if (this.port) {
      try {
        await this.port.close();
      } catch {
        // port already closed
      }
    }
  }
}
