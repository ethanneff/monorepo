import { createServices } from '@shared/services';
import { type ServiceNames } from '@/services.types';

export const services = createServices<ServiceNames>({});

export const hasStore = false;
