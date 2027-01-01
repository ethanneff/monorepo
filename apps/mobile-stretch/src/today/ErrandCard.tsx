import { Fragment } from 'react';
import { selectErrand } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { ErrandOffer } from './ErrandOffer';
import { KeptErrand } from './KeptErrand';

type Properties = {
  readonly day: string;
  /** False on a day that has enough to say already. */
  readonly mayOffer?: boolean;
};

/** A challenge that only works when out for something else, beside the day's own. */
export const ErrandCard = ({ day, mayOffer = false }: Properties) => {
  const entry = useStretch((state) => selectErrand(state, day));
  const offer = mayOffer ? <ErrandOffer day={day} /> : null;

  return (
    <Fragment>
      <ChangeAnnouncement text={entry ? 'Kept for a week' : undefined} />
      {entry ? <KeptErrand entry={entry} /> : offer}
    </Fragment>
  );
};
