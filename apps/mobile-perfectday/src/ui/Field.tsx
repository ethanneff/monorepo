import { Input, useTheme } from '@shared/components';
import { type TextInputProps } from 'react-native';
import { NAME_LENGTH } from '@/store/text';
import { radius } from '@/theme';

type Properties = {
  readonly complete?: 'email' | 'off' | 'one-time-code';
  readonly error?: string;
  readonly hint?: string;
  readonly keyboard?: TextInputProps['keyboardType'];
  readonly label: string;
  readonly length?: number;
  readonly onChange: (text: string) => void;
  readonly onSubmit?: () => void;
  readonly start?: string;
};

/** A line holds more of what someone typed when its letters stop growing. */
const MOST = 1.6;

const ignore = (): undefined => undefined;

/** A line to type in, with its name above it. */
export const Field = ({
  complete = 'off',
  error,
  hint = '',
  keyboard = 'default',
  label,
  length = NAME_LENGTH,
  onChange,
  onSubmit = ignore,
  start = '',
}: Properties) => {
  const { colors } = useTheme();
  const isPlain = complete !== 'off';

  return (
    <Input
      autoCapitalize={isPlain ? 'none' : 'sentences'}
      autoComplete={complete}
      autoCorrect={!isPlain}
      cursorColor={colors.foreground}
      defaultValue={start}
      editable
      error={error}
      keyboardType={keyboard}
      label={label}
      maxFontSizeMultiplier={MOST}
      maxLength={length}
      onChangeText={onChange}
      onSubmitEditing={onSubmit}
      placeholder={hint}
      returnKeyType="done"
      style={{
        backgroundColor: colors.card,
        borderColor: error === undefined ? colors.input : colors.destructive,
        borderRadius: radius.field,
        borderWidth: 1.5,
        fontSize: 17,
        minHeight: 50,
        paddingHorizontal: 16,
      }}
      submitBehavior="blurAndSubmit"
      textContentType={complete === 'one-time-code' ? 'oneTimeCode' : 'none'}
    />
  );
};
