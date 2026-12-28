import { type Report } from './types';

const target: { send?: Report } = {};
const waiting: Error[] = [];

/** Holds errors until the app says where they go: saved data is read first. */
export const report: Report = (error) => {
  if (target.send) {
    target.send(error);
  } else {
    waiting.push(error);
  }
};

export const sendReportsTo = (send: Report): void => {
  target.send = send;

  for (const error of waiting.splice(0)) {
    send(error);
  }
};
