import { type ReactNode, type Ref } from 'react';
import {
  type HostInstance,
  // eslint-disable-next-line no-restricted-imports
  View as RNView,
  StyleSheet,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from '../SafeAreaView/SafeAreaView';
import { useDropShadow } from '../Theme/useDropShadow';

export type ViewProperties = ViewProps &
  ViewStyle & {
    readonly absoluteFillObject?: boolean;
    readonly children?: ReactNode;
    readonly hasDropShadow?: boolean;
    readonly ref?: Ref<HostInstance>;
    readonly safeArea?: boolean;
    readonly safeAreaEdges?: SafeAreaEdges[];
  };

type SafeAreaEdges = 'bottom' | 'left' | 'right' | 'top';

export const View = ({
  absoluteFillObject,
  children,
  hasDropShadow,
  ref,
  safeArea,
  safeAreaEdges,
  style,
  ...rest
}: ViewProperties) => {
  const absolute = absoluteFillObject ? StyleSheet.absoluteFill : {};
  const dropShadowStyle = useDropShadow(hasDropShadow);
  const styles = StyleSheet.create({
    view: { ...absolute, ...dropShadowStyle, ...rest },
  });

  if (safeArea) {
    return (
      <SafeAreaView
        edges={safeAreaEdges}
        style={[styles.view, style]}
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...rest}
      >
        {children}
      </SafeAreaView>
    );
  }

  return (
    <RNView
      ref={ref}
      style={[styles.view, style]}
      // eslint-disable-next-line react/jsx-props-no-spreading
      {...rest}
    >
      {children}
    </RNView>
  );
};
