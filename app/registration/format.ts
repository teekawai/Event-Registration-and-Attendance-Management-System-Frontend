// Vietnam-time formatting for the public pages. A fixed time zone keeps the server and
// client render identical, whatever the viewer's locale.
const zone = "Asia/Ho_Chi_Minh";
const day = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: zone,
});
const clock = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: zone,
});

/** 18/12/2026 */
export const vnDate = (utc: string) => day.format(new Date(utc));
/** 08:30 */
export const vnClock = (utc: string) => clock.format(new Date(utc));
/** 08:00–09:30 */
export const vnTimeRange = (startUtc: string, endUtc: string) =>
  `${vnClock(startUtc)}–${vnClock(endUtc)}`;
/** 17/12, 17:00 */
// vi-VN writes day/month alone as "17-12", so reuse the full date.
export const vnDayTime = (utc: string) => `${vnDate(utc).slice(0, 5)}, ${vnClock(utc)}`;
/** Same day: 18/12/2026; otherwise 18/12 – 20/12/2026 (the event card's time span). */
export const vnDateRange = (startUtc: string, endUtc: string) => {
  const start = vnDate(startUtc);
  const end = vnDate(endUtc);
  if (start === end) return start;
  return `${start.slice(6) === end.slice(6) ? start.slice(0, 5) : start} – ${end}`;
};
/** 15/12 09:10 */
export const vnDayClock = (utc: string) => `${vnDate(utc).slice(0, 5)} ${vnClock(utc)}`;
