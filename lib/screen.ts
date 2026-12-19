import { LAST_WEEKDAY, SCREEN_OFF_UNTIL_HOUR } from '@/lib/constants/screen';
import { osloHour, osloIsoWeekday } from '@/lib/time';
import type { Settings } from '@/lib/types';

export const isScreenOff = (now: Date, { dayOff }: Pick<Settings, 'dayOff'>) => {
  const hour = osloHour(now);
  if (hour < SCREEN_OFF_UNTIL_HOUR) return true;
  return dayOff !== null && osloIsoWeekday(now) <= LAST_WEEKDAY && hour >= dayOff.from && hour < dayOff.to;
};
