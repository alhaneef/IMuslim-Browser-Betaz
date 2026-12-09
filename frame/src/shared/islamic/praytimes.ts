/** Prayer times computed on the device, from the sun's own position, with no
 *  network and no tables to go stale. The arithmetic is the classical
 *  solar-position approximation (declination and the equation of time from
 *  the day's julian date), accurate to about a minute against the published
 *  ephemeris references the conventions were written for. */

export type Coordinates = { latitude: number; longitude: number };

export type PrayerConvention =
  | "MWL"
  | "ISNA"
  | "Egypt"
  | "Makkah"
  | "Karachi"
  | "Dubai"
  | "Kuwait"
  | "Qatar"
  | "Singapore"
  | "Turkey"
  | "Tehran";

export type PrayerMethod = {
  /** The sun's depression angle below the horizon for Fajr, in degrees. */
  fajrAngle: number;
  /** Isha either as its own depression angle or as minutes after Maghrib,
   *  as the convention itself defines it. */
  isha: { angle: number } | { minutesAfterMaghrib: number };
};

/** The published conventions, each with its own angles (PRODUCT-SPECS 3.5). */
export const CONVENTIONS: Readonly<Record<PrayerConvention, PrayerMethod>> = {
  MWL: { fajrAngle: 18, isha: { angle: 17 } },
  ISNA: { fajrAngle: 15, isha: { angle: 15 } },
  Egypt: { fajrAngle: 19.5, isha: { angle: 17.5 } },
  Makkah: { fajrAngle: 18.5, isha: { minutesAfterMaghrib: 90 } },
  Karachi: { fajrAngle: 18, isha: { angle: 18 } },
  Dubai: { fajrAngle: 18.2, isha: { angle: 18.2 } },
  Kuwait: { fajrAngle: 18, isha: { angle: 17.5 } },
  Qatar: { fajrAngle: 18, isha: { minutesAfterMaghrib: 90 } },
  Singapore: { fajrAngle: 20, isha: { angle: 18 } },
  Turkey: { fajrAngle: 18, isha: { angle: 17 } },
  Tehran: { fajrAngle: 17.7, isha: { angle: 14 } },
};

export type AsrMadhab = "standard" | "hanafi";

export type PrayerName = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

export type PrayerTimes = Record<PrayerName, number>;

/** The prayers in the order the day meets them. */
export const PRAYER_ORDER: readonly PrayerName[] = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

/** The sun's shadow length that Asr accepts: the object's shadow equals its
 *  own height plus the noon shadow (standard) or twice it (Hanafi). */
const ASR_SHADOW: Readonly<Record<AsrMadhab, number>> = { standard: 1, hanafi: 2 };

const DEG = Math.PI / 180;
const SIN = Math.sin;
const COS = Math.cos;
const TAN = Math.tan;
const ASIN = Math.asin;
const ATAN = Math.atan;
const ATAN2 = Math.atan2;

/** Days from the julian epoch to the julian day number of a civil date
 *  (0h UT of that date). */
function julianDay(year: number, month: number, day: number): number {
  const shiftedMonth = month <= 2 ? month + 12 : month;
  const shiftedYear = month <= 2 ? year - 1 : year;
  const a = Math.floor(shiftedYear / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (shiftedYear + 4716)) +
    Math.floor(30.6001 * (shiftedMonth + 1)) +
    day +
    b -
    1524.5
  );
}

/** The sun's declination and the equation of time, in degrees and hours, for
 *  a julian day. */
function sunPosition(jd: number): { declination: number; equationHours: number } {
  const d = jd - 2451545.0;
  const meanAnomaly = (357.529 + 0.98560028 * d) % 360;
  const meanLongitude = (280.459 + 0.98564736 * d) % 360;
  const eclipticLongitude =
    meanLongitude + 1.915 * SIN(meanAnomaly * DEG) + 0.02 * SIN(2 * meanAnomaly * DEG);
  const obliquity = 23.439 - 0.00000036 * d;
  const declination = ASIN(SIN(obliquity * DEG) * SIN(eclipticLongitude * DEG)) / DEG;
  let rightAscension =
    ATAN2(COS(obliquity * DEG) * SIN(eclipticLongitude * DEG), COS(eclipticLongitude * DEG)) /
    DEG /
    15;
  rightAscension = (rightAscension + 24) % 24;
  const equationHours = meanLongitude / 15 - rightAscension;
  return { declination, equationHours };
}

/** The hour angle, in degrees from solar noon, at which the sun reaches an
 *  altitude; NaN when it never does that day (the sun circles without
 *  crossing the asked altitude near the poles). */
function degreesFromNoon(altitudeDeg: number, latitude: number, declination: number): number {
  const cosH =
    (SIN(altitudeDeg * DEG) - SIN(latitude * DEG) * SIN(declination * DEG)) /
    (COS(latitude * DEG) * COS(declination * DEG));
  if (cosH > 1 || cosH < -1) return NaN;
  return Math.acos(cosH) / DEG;
}

function intoDayMinutes(hours: number): number {
  const minutes = hours * 60;
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  return Math.round(wrapped);
}

export type PrayerOptions = {
  asr?: AsrMadhab;
  /** The zone's offset from UTC in minutes (positive east of Greenwich),
   *  fixed for the day; the caller reads it from the date's own zone. */
  timeZoneOffsetMinutes?: number;
  /** How the convention stretches on short nights. "angle" splits the
   *  night by the convention's own angles; "none" leaves the bare solar
   *  arithmetic, which stops making sense near the poles. */
  highLatitude?: "none" | "angle";
};

/** The day's prayer times, each a minute-of-the-local-day (0 to 1439),
 *  rounded to the minute. Times near the poles with "none" may be NaN when
 *  the sun never crosses the asked altitude; callers treat that as the
 *  convention not applying that day. */
export function prayerTimes(
  date: Date,
  coords: Coordinates,
  convention: PrayerConvention,
  options: PrayerOptions = {},
): PrayerTimes {
  const method = CONVENTIONS[convention];
  const asrMadhab: AsrMadhab = options.asr ?? "standard";
  const tzMinutes = options.timeZoneOffsetMinutes ?? -date.getTimezoneOffset();
  const tzHours = tzMinutes / 60;
  const highLatitude = options.highLatitude ?? "angle";

  const jd = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const { declination, equationHours } = sunPosition(jd);

  const dhuhrHours = 12 + tzHours - coords.longitude / 15 - equationHours;
  const dhuhr = intoDayMinutes(dhuhrHours);

  const horizonHours = degreesFromNoon(-0.833, coords.latitude, declination) / 15;
  const sunriseHours = dhuhrHours - horizonHours;
  const maghribHours = dhuhrHours + horizonHours;

  const asrAltitude =
    ATAN(1 / (ASR_SHADOW[asrMadhab] + TAN(Math.abs(coords.latitude - declination) * DEG))) / DEG;
  const asrHours = dhuhrHours + degreesFromNoon(asrAltitude, coords.latitude, declination) / 15;

  const fajrHours =
    dhuhrHours - degreesFromNoon(-method.fajrAngle, coords.latitude, declination) / 15;
  let ishaHours: number;
  if ("angle" in method.isha) {
    ishaHours = dhuhrHours + degreesFromNoon(-method.isha.angle, coords.latitude, declination) / 15;
  } else {
    ishaHours = maghribHours + method.isha.minutesAfterMaghrib / 60;
  }

  let times: PrayerTimes = {
    fajr: intoDayMinutes(fajrHours),
    sunrise: intoDayMinutes(sunriseHours),
    dhuhr,
    asr: intoDayMinutes(asrHours),
    maghrib: intoDayMinutes(maghribHours),
    isha: intoDayMinutes(ishaHours),
  };

  if (highLatitude === "angle" && Math.abs(coords.latitude) >= 48) {
    times = stretchForShortNight(times, method);
  }
  return times;
}

/** The angle-based stretch: the night between Maghrib and the next Fajr is
 *  shared by the convention's own angles, so both keep a share of it where
 *  the bare angles would fall in daylight or not exist at all. The night is
 *  measured from sunrise and sunset, which the sun always gives. */
function stretchForShortNight(times: PrayerTimes, method: PrayerMethod): PrayerTimes {
  const nightMinutes = (times.sunrise + 1440 - times.maghrib) % 1440;
  const fajrPortion = (method.fajrAngle / 60) * nightMinutes;
  const ishaPortion =
    "angle" in method.isha ? (method.isha.angle / 60) * nightMinutes : nightMinutes / 7;
  const stretched: PrayerTimes = {
    ...times,
    fajr: times.sunrise - fajrPortion,
    isha: times.maghrib + ishaPortion,
  };
  if (stretched.fajr < 0) stretched.fajr += 1440;
  if (stretched.isha >= 1440) stretched.isha -= 1440;
  return stretched;
}

/** The prayer coming next after a minute of the day, or null when the day's
 *  prayers are done (Isha has passed). */
export function nextPrayer(
  times: PrayerTimes,
  minutesNow: number,
): { name: PrayerName; at: number } | null {
  for (const name of PRAYER_ORDER) {
    const at = times[name];
    if (name === "sunrise") continue;
    if (at > minutesNow) return { name, at };
  }
  return null;
}
