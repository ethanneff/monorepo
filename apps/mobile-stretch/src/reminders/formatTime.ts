/** "9:00 AM", with a plain space, which `toLocaleTimeString` does not promise. */
export const formatTime = ({
  hour,
  minute,
}: {
  hour: number;
  minute: number;
}): string =>
  `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
