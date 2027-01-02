import { beforeEach, describe, expect, it } from '@jest/globals';
import { getWeekStart } from '@shared/time';
import { onboardingRoutes } from '@/navigation/getStartState';
import { useStretch } from '@/store/store';
import { getLinkState } from '../links';

const open = (link: string) => getLinkState(`stretch://test/${link}`);

const getEntries = () => useStretch.getState().entries;

const pick = async (link: string) => {
  await open(link);

  const { openToday, swap } = useStretch.getState().actions;
  const first = openToday(false);

  swap(first.id, false);

  return [first.challengeId, openToday(false).challengeId];
};

describe('test links', () => {
  beforeEach(() => {
    useStretch.getState().actions.removeAll();
  });

  it('ignores other links', async () => {
    await expect(getLinkState('stretch://recap')).resolves.toBeUndefined();
    await expect(
      getLinkState('stretch://expo-development-client/?url=x'),
    ).resolves.toBeUndefined();
  });

  it('opens the test menu without a scenario', async () => {
    await expect(getLinkState('stretch://test')).resolves.toMatchObject({
      routes: [{ name: 'Welcome' }, { name: 'TestMenu' }],
    });
  });

  it('opens the gallery, at the part the link names', async () => {
    await expect(open('gallery')).resolves.toMatchObject({
      routes: [{ name: 'Welcome' }, { name: 'Gallery' }],
    });
    await expect(open('gallery?example=step')).resolves.toMatchObject({
      routes: [
        { name: 'Welcome' },
        { name: 'Gallery', params: { example: 'step' } },
      ],
    });
  });

  it('starts where the scenario leaves someone', async () => {
    await expect(open('day30')).resolves.toMatchObject({
      routes: [{ name: 'Tabs' }],
    });
    await expect(open('new')).resolves.toMatchObject({
      routes: [{ name: 'Welcome' }],
    });
  });

  it('opens a tab', async () => {
    await expect(open('day30?open=Memories')).resolves.toMatchObject({
      routes: [{ name: 'Tabs', state: { routes: [{ name: 'Memories' }] } }],
    });
  });

  it('opens a tab at the part the link names', async () => {
    await expect(open('day30?open=You&section=plan')).resolves.toMatchObject({
      routes: [
        {
          name: 'Tabs',
          state: { routes: [{ name: 'You', params: { section: 'plan' } }] },
        },
      ],
    });
  });

  it.each(onboardingRoutes)(
    'opens $name as onboarding',
    async ({ name, step }) => {
      const state = await open(`new?open=${name}`);

      expect(state?.routes.at(-1)?.name).toBe(name);
      expect(useStretch.getState().onboarding).toStrictEqual({ step });
    },
  );

  it('opens a recap for a week with memories', async () => {
    const state = await open('day30?open=Recap');
    const { week } = state?.routes.at(-1)?.params as { week: string };

    expect(getWeekStart(week)).toBe(week);
    expect(
      Object.values(getEntries()).map(({ day }) => getWeekStart(day)),
    ).toContain(week);
  });

  it.each(['Challenge', 'Reflect', 'Reward', 'Memory'])(
    'opens %s with an entry that exists',
    async (name) => {
      const state = await open(`day7?open=${name}`);
      const { entryId } = state?.routes.at(-1)?.params as { entryId: string };

      expect(getEntries()).toHaveProperty(entryId);
    },
  );

  it('passes on what the link says', async () => {
    await expect(
      open('day2?store=trialUsed&open=Offer&trigger=recap'),
    ).resolves.toMatchObject({
      routes: [
        { name: 'Tabs' },
        { name: 'Offer', params: { trigger: 'recap' } },
      ],
    });
    await expect(open('day2?open=Legal')).resolves.toMatchObject({
      routes: [{ name: 'Tabs' }, { name: 'Legal', params: { page: 'terms' } }],
    });
  });

  it('picks the same challenges for the same seed', async () => {
    const picks = await pick('day14?open=Challenge&seed=1');

    await expect(pick('day14?seed=1')).resolves.toStrictEqual(picks);
    await expect(pick('day14?seed=2')).resolves.not.toStrictEqual(picks);
  });

  it('changes nothing when part of the link is wrong', async () => {
    await expect(open('day30?open=Nowhere')).rejects.toThrow('Nowhere');

    expect(getEntries()).toStrictEqual({});
  });

  it('says what it does not know', async () => {
    await expect(open('day99')).rejects.toThrow('day99');
    await expect(open('day2?open=Nowhere')).rejects.toThrow('Nowhere');
    await expect(open('day2?store=rich')).rejects.toThrow('rich');
    await expect(open('clock?days=soon')).rejects.toThrow('soon');
    await expect(open('day2?seed=any')).rejects.toThrow('any');
  });
});
