import { addDays } from '@/rules/days';

export type Check = (value: unknown) => boolean;
export type Fields = Record<string, unknown>;
export type Shape = Record<string, Check>;

export const isText: Check = (value) => typeof value === 'string';
export const isTime: Check = (value) => Number.isFinite(value);
export const isFlag: Check = (value) => typeof value === 'boolean';
export const isDay: Check = (value) =>
  typeof value === 'string' && addDays(value, 0) === value;

export const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isOneOf =
  (...options: unknown[]): Check =>
  (value) =>
    options.includes(value);

export const isMaybe =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);

export const isTexts: Check = (value) =>
  Array.isArray(value) && value.every((item) => isText(item));

export const isShaped =
  (shape: Shape): Check =>
  (value) =>
    isFields(value) &&
    Object.entries(shape).every(([key, check]) => check(value[key]));
