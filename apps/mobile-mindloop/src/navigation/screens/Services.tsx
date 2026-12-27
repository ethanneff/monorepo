import { SafeAreaView } from '@shared/components';
import { ServicesCheck } from '@shared/services/check';
import { services } from '@/services';

export const ServicesScreen = () => {
  return (
    // The tabs have no header to clear the status bar.
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1 }}
    >
      <ServicesCheck services={services} />
    </SafeAreaView>
  );
};
