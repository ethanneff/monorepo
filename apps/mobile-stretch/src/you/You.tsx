import { Placeholder } from '@shared/components';
import { testTools } from '@/navigation/testTools';

export const YouScreen = () => (
  <Placeholder title="You">
    {testTools ? <testTools.OpenButton /> : null}
  </Placeholder>
);
