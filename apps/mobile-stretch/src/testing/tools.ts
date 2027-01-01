import { GalleryScreen } from './Gallery';
import { ServicesScreen } from './Services';
import { TestMenuScreen } from './TestMenu';

export { listenForLinks } from './links';
export { OpenButton } from './OpenButton';

export const screens = {
  Gallery: { options: { headerShown: false }, screen: GalleryScreen },
  Services: { options: { title: 'Check services' }, screen: ServicesScreen },
  TestMenu: { options: { title: 'Test menu' }, screen: TestMenuScreen },
};
