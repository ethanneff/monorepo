import { ServicesScreen } from './Services';
import { TestMenuScreen } from './TestMenu';

export { listenForLinks } from './links';
export { OpenButton } from './OpenButton';

export const screens = {
  Services: { options: { title: 'Check services' }, screen: ServicesScreen },
  TestMenu: { options: { title: 'Test menu' }, screen: TestMenuScreen },
};
