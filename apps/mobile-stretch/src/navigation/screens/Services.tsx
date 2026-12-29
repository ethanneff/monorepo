import { ServicesCheck } from '@shared/services/check';
import { services } from '@/services';

export const ServicesScreen = () => {
  return <ServicesCheck services={services} />;
};
