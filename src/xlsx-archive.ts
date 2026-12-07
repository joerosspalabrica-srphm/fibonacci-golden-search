const xlsxMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const crcTable = Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (~crc) >>> 0;
}

// XLSX is an Open Packaging Convention archive. Stored ZIP entries keep this export dependency-free.
export function createXlsxArchive(parts: Readonly<Record<string, string>>) {
  const encoder = new TextEncoder();
  const records: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let directoryLength = 0;

  for (const [path, xml] of Object.entries(parts)) {
    const name = encoder.encode(path);
    const content = encoder.encode(xml);
    const crc = crc32(content);
    const record = new Uint8Array(30 + name.length);
    const header = new DataView(record.buffer);
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x800, true);
    header.setUint16(12, 33, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, content.length, true);
    header.setUint32(22, content.length, true);
    header.setUint16(26, name.length, true);
    record.set(name, 30);
    records.push(record, content);

    const entry = new Uint8Array(46 + name.length);
    const index = new DataView(entry.buffer);
    index.setUint32(0, 0x02014b50, true);
    index.setUint16(4, 20, true);
    index.setUint16(6, 20, true);
    index.setUint16(8, 0x800, true);
    index.setUint16(14, 33, true);
    index.setUint32(16, crc, true);
    index.setUint32(20, content.length, true);
    index.setUint32(24, content.length, true);
    index.setUint16(28, name.length, true);
    index.setUint32(42, offset, true);
    entry.set(name, 46);
    directory.push(entry);
    directoryLength += entry.length;
    offset += record.length + content.length;
  }

  const end = new Uint8Array(22);
  const tail = new DataView(end.buffer);
  tail.setUint32(0, 0x06054b50, true);
  tail.setUint16(8, directory.length, true);
  tail.setUint16(10, directory.length, true);
  tail.setUint32(12, directoryLength, true);
  tail.setUint32(16, offset, true);
  return new Blob([...records, ...directory, end], { type: xlsxMime });
}
