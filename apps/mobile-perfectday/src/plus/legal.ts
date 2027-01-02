import { openBrowserAsync } from 'expo-web-browser';
import { services } from '@/services';

const SITE = 'https://eneff.com/bestdayyet';

const open = async (page: string): Promise<void> => {
  try {
    await openBrowserAsync(`${SITE}/${page}`);
  } catch (error) {
    services.errors.capture(error);
  }
};

export const openPrivacy = (): void => {
  void open('privacy');
};

export const openTerms = (): void => {
  void open('terms');
};
