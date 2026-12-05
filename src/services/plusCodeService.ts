import {
  decode,
  isValid,
  isShort,
  isFull,
  recoverNearest,
} from "@erikmichelson/open-location-code-ts";

export interface PlusCodeLocation {
  originalCode: string;
  fullCode: string;
  latitude: number;
  longitude: number;
  latitudeLo: number;
  longitudeLo: number;
  latitudeHi: number;
  longitudeHi: number;
}

export function resolvePlusCode(
  input: string,
  reference?: {
    latitude: number;
    longitude: number;
  },
): PlusCodeLocation {
  const code = input.trim().toUpperCase().replace(/\s+/g, "");

  if (!isValid(code)) {
    throw new Error("Invalid Plus Code.");
  }

  let fullCode: string;

  if (isFull(code)) {
    fullCode = code;
  } else if (isShort(code)) {
    if (!reference) {
      throw new Error("A city, locality or reference location is required.");
    }

    fullCode = recoverNearest(code, reference.latitude, reference.longitude);
  } else {
    throw new Error("Unsupported Plus Code format.");
  }

  const area = decode(fullCode);

  return {
    originalCode: code,
    fullCode,
    latitude: area.latitudeCenter,
    longitude: area.longitudeCenter,
    latitudeLo: area.latitudeLo,
    longitudeLo: area.longitudeLo,
    latitudeHi: area.latitudeHi,
    longitudeHi: area.longitudeHi,
  };
}
