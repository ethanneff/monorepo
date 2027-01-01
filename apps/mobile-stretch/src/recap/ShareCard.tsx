import { View } from '@shared/components';
import { type Challenge } from '@/challenges/types';
import { storeLink } from '@/storeLink';
import { gradients } from '@/theme';
import { type Recap } from '@/types';
import { describeKinds, explainBars, getHeadline } from './describeWeek';
import { type WeekDay } from './getWeekDays';
import { PictureHead } from './PictureHead';
import { PictureText } from './PictureText';
import { RingsMark } from './RingsMark';
import { WeekBars } from './WeekBars';

type Properties = {
  readonly activeDays: number;
  readonly categories: Recap['categories'];
  readonly challenge?: Pick<Challenge, 'category' | 'text'>;
  readonly days: WeekDay[];
  /** The week's, such as "Last week". */
  readonly name: string;
  /** Only when the person added it to this picture. */
  readonly note?: string;
  /** Only when the person added it to this picture. */
  readonly photoUri?: string;
  readonly width: number;
};

/** Every size below is a share of this, so the picture looks the same anywhere. */
const DESIGN_WIDTH = 360;
const [, MIDDLE, END] = gradients.dusk;
const DUSK = `linear-gradient(to bottom right, ${gradients.dusk.join(', ')})`;
/** Straight down, so the photo fades into it without an edge. */
const UNDER_PHOTO = `linear-gradient(to bottom, ${MIDDLE} 40%, ${END})`;

/** The picture someone sends. It has to make sense to a person who sees only this. */
export const ShareCard = ({
  activeDays,
  categories,
  challenge,
  days,
  name,
  note,
  photoUri,
  width,
}: Properties) => {
  const unit = width / DESIGN_WIDTH;

  return (
    <View
      backgroundImage={photoUri ? UNDER_PHOTO : DUSK}
      gap={24 * unit}
      minHeight={450 * unit}
      width={width}
    >
      <PictureHead
        photoUri={photoUri}
        title={getHeadline(activeDays, name)}
        unit={unit}
      />
      <View
        flexGrow={1}
        gap={24 * unit}
        justifyContent="space-between"
        paddingBottom={28 * unit}
        paddingHorizontal={28 * unit}
      >
        <View gap={12 * unit}>
          <WeekBars
            days={days}
            unit={unit}
          />
          <PictureText
            size={13 * unit}
            title={[explainBars(days), describeKinds(categories)]
              .filter((part) => part !== undefined)
              .map((part) => `${part}.`)
              .join(' ')}
          />
        </View>
        {challenge === undefined ? null : (
          <View gap={4 * unit}>
            <PictureText
              size={13 * unit}
              title={`One ${challenge.category} thing I tried`}
            />
            <PictureText
              size={19 * unit}
              title={challenge.text}
            />
            {note === undefined ? null : (
              <PictureText
                lines={6}
                size={15 * unit}
                title={note.trim()}
              />
            )}
          </View>
        )}
        <View
          alignItems="center"
          flexDirection="row"
          gap={12 * unit}
        >
          <RingsMark size={36 * unit} />
          <View flex={1}>
            <PictureText
              isHeading
              lineHeight={1.2}
              size={20 * unit}
              title={storeLink.name}
            />
            <PictureText
              size={13 * unit}
              title="An app for one small new thing a day, so weeks don’t blur together."
            />
            {storeLink.address === undefined ? null : (
              <PictureText
                size={15 * unit}
                title={`Get it at ${storeLink.address}`}
              />
            )}
          </View>
        </View>
      </View>
    </View>
  );
};
