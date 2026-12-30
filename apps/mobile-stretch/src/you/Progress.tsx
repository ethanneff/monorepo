import { Row, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { now } from '@/clock';
import { BarRow } from '@/insights/BarRow';
import { getDay } from '@/rules/days';
import { getLevel } from '@/rules/points';
import {
  selectCategoryPoints,
  selectMeter,
  selectNewDays,
  selectStreak,
} from '@/store/selectors';
import { useStretch } from '@/store/store';
import { count } from '@/today/count';
import { type Category } from '@/types';
import { categories } from '@/ui/categories';
import { GradientCard } from '@/ui/GradientCard';
import { RingMeter } from '@/ui/RingMeter';
import { SectionTitle } from '@/ui/SectionTitle';
import { Stat } from '@/ui/Stat';
import { Words } from '@/ui/Words';

const order = Object.keys(categories) as Category[];

/** How far someone has come: their level, meter, days, and kinds of challenge. */
export const Progress = () => {
  const today = getDay(now());
  const points = useStretch(selectCategoryPoints);
  const meter = useStretch((state) => selectMeter(state, today));
  const newDays = useStretch((state) => selectNewDays(state, today));
  const { current, longest, total } = useStretch((state) =>
    selectStreak(state, today),
  );
  const sum = Object.values(points).reduce((all, some) => all + some, 0);
  const { level, next } = getLevel(sum);
  const toNext = `${count(next - sum, 'point')} to level ${level + 1}`;

  return (
    <View gap={spacing.$32}>
      <GradientCard isCompact>
        <View
          accessibilityLabel={`Level ${level}, ${toNext}`}
          accessible
          gap={spacing.$2}
        >
          <Words
            isOnGradient
            size="title"
            title={`Level ${level}`}
          />
          <Words
            isOnGradient
            title={toNext}
          />
        </View>
        <RingMeter
          isOnGradient
          newDays={newDays}
          size="small"
          value={meter}
        />
      </GradientCard>
      <Row
        columnGap={spacing.$16}
        flexWrap="wrap"
      >
        <Stat
          label={current === 1 ? 'day in a row' : 'days in a row'}
          value={current}
        />
        <Stat
          label="most in a row"
          value={longest}
        />
        <Stat
          label={total === 1 ? 'day in all' : 'days in all'}
          value={total}
        />
      </Row>
      <View gap={spacing.$20}>
        <View gap={spacing.$4}>
          <SectionTitle title="Your points" />
          <Words
            color="mutedForeground"
            title="Each line fills up on the way to the next level."
          />
        </View>
        {order.map((category) => {
          const { color, icon, title } = categories[category];
          const own = getLevel(points[category]);

          return (
            <BarRow
              color={color}
              detail={`level ${own.level}`}
              icon={icon}
              key={category}
              label={title}
              share={own.progress}
              value={count(points[category], 'point')}
            />
          );
        })}
      </View>
    </View>
  );
};
