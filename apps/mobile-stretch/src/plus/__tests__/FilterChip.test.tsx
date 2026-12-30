import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { noop } from '@/ui/testing';
import { FilterChip } from '../FilterChip';

describe('a filter chip', () => {
  it.each([true, false])(
    'has a circle when checked is %s, so a tap moves nothing',
    async (checked) => {
      await render(
        <FilterChip
          checked={checked}
          onChange={noop}
          title="Reflective"
          value="reflective"
        />,
      );

      expect(
        screen.container.queryAll(
          ({ props }) => props.accessibilityElementsHidden === true,
        ),
      ).toHaveLength(1);
    },
  );
});
