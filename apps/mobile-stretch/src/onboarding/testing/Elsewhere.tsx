import { useRoute } from '@react-navigation/native';
import { Words } from '@/ui/Words';

/** Stands in for a screen of another part of the app, and says how it opened. */
export const Elsewhere = () => {
  const { name, params: parameters = {} } = useRoute();

  return <Words title={`${name} ${JSON.stringify(parameters)}`} />;
};
