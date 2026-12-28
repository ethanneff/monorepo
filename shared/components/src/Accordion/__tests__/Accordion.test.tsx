import { afterEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from '../../Text/Text';
import { configureTheme } from '../../Theme/configureTheme';
import { Accordion, AccordionItem } from '../Accordion';

describe('accordion', () => {
  afterEach(() => {
    configureTheme({});
  });

  it("draws its arrow in the theme's text color", async () => {
    configureTheme({ light: { foreground: '#123456' } });
    await render(
      <Accordion>
        <AccordionItem
          title="Question"
          value="question"
          withDivider={false}
        >
          <Text title="Answer" />
        </AccordionItem>
      </Accordion>,
    );
    const [arrow] = screen.container.queryAll(
      ({ props }) => props.name === 'chevron-down',
    );

    expect(arrow.props.color).toBe('#123456');
  });
});
