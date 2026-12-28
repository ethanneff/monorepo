import { useState } from 'react';
import { Announcement } from './Announcement';

type Properties = {
  /** Left out while there is nothing to say. */
  readonly text?: string;
};

/** Reads out words on the page each time they change, but not when it opens. */
export const ChangeAnnouncement = ({ text }: Properties) => {
  const [last, setLast] = useState(text);
  const [hasChanged, setHasChanged] = useState(false);

  if (text !== last) {
    setLast(text);
    setHasChanged(true);
  }

  return hasChanged && text !== undefined ? <Announcement text={text} /> : null;
};
