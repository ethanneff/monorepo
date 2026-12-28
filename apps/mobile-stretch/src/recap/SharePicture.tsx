import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { shareAsync } from 'expo-sharing';
import {
  type ComponentRef,
  Fragment,
  useCallback,
  useRef,
  useState,
} from 'react';
import {
  // eslint-disable-next-line no-restricted-imports
  View as NativeView,
  PixelRatio,
  Platform,
  // The shared package has no wrapper for these two.
  // eslint-disable-next-line no-restricted-imports
  useWindowDimensions,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { getMemoryText } from '@/memories/getMemoryText';
import { attempt } from '@/store/attempt';
import { clearCopies, getPhotoUri, holdShared } from '@/store/photos';
import { ActionButton } from '@/ui/ActionButton';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { useTextSize } from '@/ui/useTextSize';
import { getHeadline } from './describeWeek';
import { ShareCard } from './ShareCard';
import { type RecapWeek } from './useRecap';

const RADIUS = 20;
/** Small enough to see all of it, with the choices under it. */
const PREVIEW_SHARE = 0.72;
/** In pixels, as wide as a story, on every phone. */
const PICTURE_WIDTH = 1080;
const FILE_NAME = 'my-week-with-stretch.jpg';

export const SharePicture = ({ recap }: { readonly recap: RecapWeek }) => {
  const { activeDays, bestEntry, categories, days, name } = recap;
  const { note, photo } = bestEntry ?? {};
  const category = getChallenge(bestEntry?.challengeId ?? '')?.category;
  const challenge =
    bestEntry && category
      ? { category, text: getMemoryText(bestEntry) }
      : undefined;
  const { width } = useWindowDimensions();
  const pictureRef = useRef<ComponentRef<typeof NativeView>>(null);
  const [hasNote, setHasNote] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [state, setState] = useState<'failed' | 'idle' | 'sharing'>('idle');
  const { isLarge } = useTextSize();
  const previewWidth =
    (width - 2 * spacing.$24) * (isLarge ? 1 : PREVIEW_SHARE);

  const handleNote = useCallback(() => {
    setHasNote((isOn) => !isOn);
  }, []);

  const handlePhoto = useCallback(() => {
    setHasPhoto((isOn) => !isOn);
  }, []);

  const handleShare = useCallback(async () => {
    setState('sharing');

    try {
      const uri = await captureRef(pictureRef, {
        format: 'jpg',
        quality: 0.95,
      });

      await shareAsync(holdShared(uri, FILE_NAME), {
        dialogTitle: 'Share your week',
        mimeType: 'image/jpeg',
        UTI: 'public.jpeg',
      });

      // An app on Android can still be reading it. There the next picture, the
      // next start, or deleting everything removes it.
      if (Platform.OS === 'ios') {
        attempt(clearCopies);
      }

      track('recap_shared', { active_days: activeDays });
      setState('idle');
    } catch {
      setState('failed');
    }
  }, [activeDays]);

  const renderCard = (cardWidth: number) => (
    <ShareCard
      activeDays={activeDays}
      categories={categories}
      challenge={challenge}
      days={days}
      name={name}
      note={hasNote ? note : undefined}
      photoUri={hasPhoto && photo ? getPhotoUri(photo) : undefined}
      width={cardWidth}
    />
  );

  return (
    <View flex={1}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        left={0}
        pointerEvents="none"
        position="absolute"
        top={0}
      >
        <NativeView
          collapsable={false}
          ref={pictureRef}
        >
          {renderCard(PICTURE_WIDTH / PixelRatio.get())}
        </NativeView>
      </View>
      <Page
        footer={
          <Fragment>
            {state === 'failed' ? (
              <Notice
                text="The picture could not be made. Try again."
                tone="error"
              />
            ) : null}
            <ActionButton
              loading={state === 'sharing'}
              onPress={handleShare}
              title="Share this picture"
            />
          </Fragment>
        }
        lead="People see this picture and nothing else."
        title="Share your week"
      >
        {photo || note ? (
          <View>
            {photo ? (
              <ListRow
                detail="Only in this picture"
                icon="image-outline"
                isOn={hasPhoto}
                onPress={handlePhoto}
                title="Add my photo"
              />
            ) : null}
            {note ? (
              <ListRow
                detail="Only in this picture"
                icon="text"
                isOn={hasNote}
                onPress={handleNote}
                title="Add my note"
              />
            ) : null}
          </View>
        ) : null}
        <View
          accessibilityLabel={[
            `Your picture. ${getHeadline(activeDays, name)}.`,
            challenge?.text,
            hasNote ? note : undefined,
            hasPhoto ? 'With your photo.' : undefined,
          ]
            .filter((part) => part !== undefined)
            .join(' ')}
          accessibilityRole="image"
          accessible
          alignSelf="center"
          borderCurve="continuous"
          borderRadius={RADIUS}
          overflow="hidden"
        >
          {renderCard(previewWidth)}
        </View>
      </Page>
    </View>
  );
};
