import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { use, useCallback, useEffect, useRef, useState } from 'react';
import {
  type HostInstance,
  Keyboard,
  // The shared field has one line and no larger text.
  // eslint-disable-next-line no-restricted-imports
  TextInput,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { fonts } from '@/theme';
import { Announcement } from './Announcement';
import { Glyph } from './Glyph';
import { icons } from './icons';
import { RevealContext } from './reveal';
import { TextAction } from './TextAction';
import { useGrowingNote } from './useGrowingNote';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Kind = 'code' | 'line' | 'note' | 'search';

type Properties = Pick<
  TextInputProps,
  | 'autoComplete'
  | 'keyboardType'
  | 'onSubmitEditing'
  | 'placeholder'
  | 'returnKeyType'
  | 'textContentType'
> & {
  readonly defaultValue?: string;
  /** What is wrong with what was typed. Shown right under the field and read out. */
  readonly error?: string;
  /** For a label the page already says. It is still read out. */
  readonly hidesLabel?: boolean;
  readonly kind?: Kind;
  readonly label: string;
  readonly onChange: (text: string) => void;
  /** Opens the keyboard with the page, when typing is all the page is for. */
  readonly startsOpen?: boolean;
  /** Without it the field keeps its own text, from `defaultValue`. */
  readonly value?: string;
};

const sizes: Record<
  Kind,
  { fontSize: number; minHeight: number; most: number }
> = {
  code: { fontSize: 28, minHeight: 64, most: 1.4 },
  // Any larger, and a small phone cuts the example of an email address.
  line: { fontSize: 18, minHeight: 64, most: 1.65 },
  note: { fontSize: 16, minHeight: 112, most: 2 },
  search: { fontSize: 17, minHeight: 56, most: 1.8 },
};

/** An iPhone shrinks a hint that doesn't fit to less than the text around it. */
const hidesHint = (kind: Kind, isLarge: boolean): boolean =>
  kind === 'search' && isLarge;

/** Everything people type in: a line, a longer note, a code, or a search. */
export const Field = ({
  autoComplete,
  defaultValue = '',
  error,
  hidesLabel = false,
  keyboardType,
  kind = 'line',
  label,
  onChange,
  onSubmitEditing,
  placeholder,
  returnKeyType,
  startsOpen = false,
  textContentType,
  value,
}: Properties) => {
  const { borderRadius, colors } = useTheme();
  const { fit, isLarge } = useTextSize();
  const { follow, show } = use(RevealContext);
  const partRef = useRef<HostInstance>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [typed, setTyped] = useState(defaultValue);
  const text = value ?? typed;
  const { fontSize, minHeight, most } = sizes[kind];
  const isNote = kind === 'note';
  const isSearch = kind === 'search';
  const edge = isFocused ? colors.primary : colors.input;

  // The keyboard and the footer on top of it must not hide the field.
  useEffect(() => {
    if (!isFocused) return undefined;

    const followPart = () => {
      follow(partRef.current);
    };
    const subscription = Keyboard.addListener('keyboardDidShow', followPart);

    followPart();

    return () => {
      subscription.remove();
      follow(null);
    };
  }, [follow, isFocused]);

  const handleErrorLayout = useCallback(() => {
    show(partRef.current);
  }, [show]);

  // At large text the keyboard closes for the error, and the page moves with it.
  useEffect(() => {
    if (error === undefined) return undefined;

    const subscription = Keyboard.addListener(
      'keyboardDidHide',
      handleErrorLayout,
    );

    return () => {
      subscription.remove();
    };
  }, [error, handleErrorLayout]);

  const growth = useGrowingNote({ isFocused, isNote, partRef, text });

  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);

  const handleChange = useCallback(
    (next: string) => {
      setTyped(next);
      onChange(next);
    },
    [onChange],
  );

  const handleClear = useCallback(() => {
    inputRef.current?.clear();
    handleChange('');
    inputRef.current?.focus();
  }, [handleChange]);

  return (
    <View
      collapsable={false}
      gap={spacing.$8}
      ref={partRef}
    >
      {hidesLabel ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Words
            size="strong"
            title={label}
          />
        </View>
      )}
      <View
        alignItems="center"
        backgroundColor={colors.card}
        borderColor={error === undefined ? edge : colors.destructive}
        borderRadius={borderRadius.$16}
        borderWidth={1}
        flexDirection="row"
        gap={spacing.$12}
        paddingHorizontal={spacing.$16}
      >
        {isSearch ? (
          <Glyph
            color={colors.mutedForeground}
            name={icons.search}
          />
        ) : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityRole={isSearch ? 'search' : undefined}
          autoCapitalize={isNote ? 'sentences' : 'none'}
          autoComplete={autoComplete}
          autoCorrect={isNote}
          // Only for a page that is there to type in.
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={startsOpen}
          cursorColor={colors.primary}
          // An iPhone only makes a note taller when it is given its text again.
          defaultValue={value === undefined ? typed : undefined}
          keyboardType={keyboardType}
          multiline={isNote}
          onBlur={handleBlur}
          onChangeText={handleChange}
          onFocus={handleFocus}
          onSubmitEditing={onSubmitEditing}
          placeholder={hidesHint(kind, isLarge) ? undefined : placeholder}
          placeholderTextColor={colors.mutedForeground}
          ref={inputRef}
          returnKeyType={returnKeyType}
          scrollEnabled={!isNote}
          selectionColor={colors.primary}
          style={{
            ...fit(fontSize, fontSize * 1.5, most),
            color: colors.foreground,
            flex: 1,
            fontFamily: fonts.body.regular,
            // A line height moves the text of a one-line field off its middle.
            ...(!isNote && { lineHeight: undefined }),
            minHeight,
            paddingVertical: isNote ? spacing.$16 : spacing.$12,
            textAlignVertical: isNote ? 'top' : 'center',
            ...(kind === 'code' && {
              fontVariant: ['tabular-nums'],
              letterSpacing: spacing.$8,
            }),
          }}
          textContentType={textContentType}
          value={value}
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...growth}
        />
        {isSearch && text !== '' ? (
          <TextAction
            onPress={handleClear}
            title="Clear"
          />
        ) : null}
      </View>
      {error === undefined ? null : (
        <View
          accessibilityLabel={error}
          accessibilityRole="alert"
          accessible
          onLayout={handleErrorLayout}
        >
          <Announcement text={error} />
          <Words
            color="destructive"
            title={error}
          />
        </View>
      )}
    </View>
  );
};
