import { createHash } from "node:crypto";

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const MAX_FRAME = 64 * 1024;

export function websocketAccept(key) {
  return createHash("sha1").update(`${key}${GUID}`).digest("base64");
}

export function encodeWebSocketFrame(value, opcode = 1) {
  const payload = Buffer.isBuffer(value) ? value : Buffer.from(String(value));
  if (payload.length > MAX_FRAME) throw new Error("Frame WebSocket demasiado grande.");
  let header;
  if (payload.length < 126) {
    header = Buffer.from([0x80 | opcode, payload.length]);
  } else {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(payload.length, 2);
  }
  return Buffer.concat([header, payload]);
}

// O servidor recebe frames mascarados (como exige o protocolo) e envia frames sem máscara.
export function consumeWebSocketFrames(context, chunk, onMessage, onClose = () => {}) {
  context.buffer = Buffer.concat([context.buffer ?? Buffer.alloc(0), chunk]);
  while (context.buffer.length >= 2) {
    const b0 = context.buffer[0], b1 = context.buffer[1];
    const fin = (b0 & 0x80) !== 0;
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let length = b1 & 0x7f;
    let offset = 2;
    if ((b0 & 0x70) !== 0 || !masked) return onClose(1002, "Frame inválido");
    if (length === 126) {
      if (context.buffer.length < 4) return;
      length = context.buffer.readUInt16BE(2);
      offset = 4;
    } else if (length === 127) {
      if (context.buffer.length < 10) return;
      const big = context.buffer.readBigUInt64BE(2);
      if (big > BigInt(MAX_FRAME)) return onClose(1009, "Frame demasiado grande");
      length = Number(big);
      offset = 10;
    }
    if (length > MAX_FRAME) return onClose(1009, "Frame demasiado grande");
    if (context.buffer.length < offset + 4 + length) return;
    const mask = context.buffer.subarray(offset, offset + 4);
    offset += 4;
    const payload = Buffer.from(context.buffer.subarray(offset, offset + length));
    context.buffer = context.buffer.subarray(offset + length);
    for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];

    if (opcode === 0x8) return onClose(1000, "Fecho solicitado");
    if (opcode === 0x9) { context.socket.write(encodeWebSocketFrame(payload, 0xA)); continue; }
    if (opcode === 0xA) continue;
    if (opcode !== 0x1 || !fin) return onClose(1003, "Apenas mensagens de texto completas são aceites");
    onMessage(payload.toString("utf8"));
  }
}

export function closeWebSocket(socket, code = 1000, reason = "") {
  if (!socket || socket.destroyed) return;
  const text = Buffer.from(String(reason).slice(0, 100));
  const payload = Buffer.alloc(2 + text.length);
  payload.writeUInt16BE(code, 0);
  text.copy(payload, 2);
  try { socket.write(encodeWebSocketFrame(payload, 0x8)); } catch { /* socket já fechado */ }
  socket.end();
}
