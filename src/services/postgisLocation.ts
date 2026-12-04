export interface PostgisPoint {
  longitude: number;
  latitude: number;
}

export function parsePostgisPoint(value: unknown): PostgisPoint | null {
  if (typeof value !== "string") return null;

  const hex = value.startsWith("\\x") ? value.slice(2) : value;
  if (!hex || hex.length % 2 !== 0 || !/^[\da-f]+$/i.test(hex)) return null;

  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  if (bytes.length < 5 || (bytes[0] !== 0 && bytes[0] !== 1)) return null;

  const littleEndian = bytes[0] === 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const type = view.getUint32(1, littleEndian);
  const hasSrid = (type & 0x20000000) !== 0;
  const hasZ = (type & 0x80000000) !== 0;
  const hasM = (type & 0x40000000) !== 0;
  const geometryType = type & 0x1fffffff;

  if (geometryType !== 1 || hasZ || hasM) return null;

  let coordinateOffset = 5;
  if (!hasSrid) return null;

  if (bytes.length < coordinateOffset + 4) return null;

  if (view.getUint32(coordinateOffset, littleEndian) !== 4326) {
    return null;
  }

  coordinateOffset += 4;

  if (bytes.length !== coordinateOffset + 16) return null;

  const longitude = view.getFloat64(coordinateOffset, littleEndian);
  const latitude = view.getFloat64(coordinateOffset + 8, littleEndian);
  if (
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180 ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    return null;
  }

  return { longitude, latitude };
}
