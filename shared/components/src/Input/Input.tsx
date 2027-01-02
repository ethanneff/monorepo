'use client';

import { useCallback, useRef, useState } from 'react';
import {
  // eslint-disable-next-line no-restricted-imports
  TextInput,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { Icon, type IconName } from '../Icon/Icon';
import { Text } from '../Text/Text';
import { getFont } from '../Theme/fonts';
import { getTapSize } from '../Theme/getTapSize';
import { useTheme } from '../Theme/useTheme';
import { Touchable } from '../Touchable/Touchable';
import { View } from '../View/View';

export type InputReference = TextInputInstance;

type Properties = RequiredTextInputProperties &
  TextInputProps & {
    readonly error?: string;
    readonly label?: string;
    readonly ref?: React.Ref<InputReference>;
  };

type RequiredTextInputProperties = Required<
  Pick<
    TextInputProps,
    | 'autoCapitalize'
    | 'autoComplete'
    | 'autoCorrect'
    | 'defaultValue'
    | 'editable'
    | 'keyboardType'
    | 'onChangeText'
    | 'onSubmitEditing'
    | 'placeholder'
    | 'returnKeyType'
    | 'submitBehavior'
    | 'textContentType'
  >
>;

const getAction = (
  secureTextEntry: boolean | undefined,
): { icon: IconName; name: string } => {
  if (secureTextEntry === undefined) {
    return { icon: 'close', name: 'Clear text' };
  }
  return secureTextEntry
    ? { icon: 'eye', name: 'Show password' }
    : { icon: 'eye-off', name: 'Hide password' };
};

const iconSize = 16;

export const Input = ({
  autoCapitalize,
  autoComplete,
  autoCorrect,
  cursorColor,
  defaultValue,
  editable,
  error = '',
  keyboardType,
  label,
  maxFontSizeMultiplier,
  maxLength,
  onChangeText,
  onSubmitEditing,
  placeholder,
  ref,
  returnKeyType,
  secureTextEntry,
  style,
  submitBehavior,
  textContentType,
}: Properties) => {
  const inputRef = useRef<InputReference>(null);
  const [value, setValue] = useState(defaultValue);
  const [isSecureTextEntry, setIsSecureTextEntry] = useState(secureTextEntry);
  const { colors, spacing } = useTheme();
  const cursor = cursorColor ?? colors.primary;

  const handleChangeText = useCallback(
    (text: string) => {
      setValue(text);
      onChangeText(text);
    },
    [onChangeText],
  );

  const handleIconPress = useCallback(() => {
    if (secureTextEntry !== undefined) {
      setIsSecureTextEntry(!isSecureTextEntry);
      return;
    }
    setValue('');
    onChangeText('');
    inputRef.current?.focus();
  }, [onChangeText, secureTextEntry, isSecureTextEntry]);

  const handleLabelPress = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const handleReference = useCallback(
    (node: InputReference | null) => {
      inputRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  const showIcon = value.length > 0;
  const action = getAction(isSecureTextEntry);
  const tapSize = getTapSize();

  return (
    <View gap={spacing.$4}>
      {label ? (
        <Touchable
          onPress={handleLabelPress}
          withoutFeedback
        >
          <Text
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            title={label}
            variant="small"
          />
        </Touchable>
      ) : null}
      <View>
        <TextInput
          accessibilityLabel={label}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={autoCorrect}
          cursorColor={cursor}
          editable={editable}
          keyboardType={keyboardType}
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          maxLength={maxLength}
          onChangeText={handleChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          ref={handleReference}
          returnKeyType={returnKeyType}
          secureTextEntry={isSecureTextEntry}
          selectionColor={cursor}
          style={[
            {
              ...getFont('body', 'regular'),
              backgroundColor: colors.background,
              borderColor: error ? colors.destructive : colors.border,
              borderRadius: spacing.$8,
              borderWidth: 1,
              color: colors.foreground,
              padding: spacing.$8,
              paddingRight: showIcon ? tapSize : spacing.$8,
            },
            style,
          ]}
          submitBehavior={submitBehavior}
          textContentType={textContentType}
          value={value}
        />
        {showIcon ? (
          <View
            bottom={0}
            justifyContent="center"
            position="absolute"
            right={0}
            top={0}
          >
            <Touchable
              accessibilityLabel={action.name}
              accessibilityRole="button"
              disabled={!editable}
              onPress={handleIconPress}
              style={{
                alignItems: 'flex-end',
                height: tapSize,
                justifyContent: 'center',
                paddingRight: spacing.$8,
                width: tapSize,
              }}
            >
              <Icon
                color={colors.mutedForeground}
                name={action.icon}
                size={iconSize}
              />
            </Touchable>
          </View>
        ) : null}
      </View>
      {error ? (
        <Text
          color="destructive"
          title={error}
          variant="xsmall"
        />
      ) : null}
    </View>
  );
};
