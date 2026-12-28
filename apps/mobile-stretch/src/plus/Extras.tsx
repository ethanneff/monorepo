import { useAccess } from '@/access';
import { ExtrasPicker } from './ExtrasPicker';
import { ExtrasPreview } from './ExtrasPreview';

export const ExtrasScreen = () => {
  const { isPlus } = useAccess();

  return isPlus ? <ExtrasPicker /> : <ExtrasPreview />;
};
