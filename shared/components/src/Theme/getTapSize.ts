import { spacing } from '@shared/utils';
import { Platform } from 'react-native';

/** The smallest width and height that is easy to tap. */
export const getTapSize = () =>
  Platform.OS === 'android' ? spacing.$48 : spacing.$44;
