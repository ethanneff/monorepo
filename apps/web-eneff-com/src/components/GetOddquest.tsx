import { oddquest } from '@/src/utils/oddquest';

const buttonClass =
  'inline-block rounded-lg bg-primary text-primary-foreground px-6 py-3 hover:opacity-90 transition-opacity duration-300';

/** A link to each store that has Oddquest. */
export const GetOddquest = () => {
  const { apple, google } = oddquest.stores;

  if (!apple && !google) {
    return <p>Coming to iPhone and Android.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        {apple ? (
          <a
            className={buttonClass}
            href={apple}
          >
            Get it for iPhone
          </a>
        ) : null}
        {google ? (
          <a
            className={buttonClass}
            href={google}
          >
            Get it for Android
          </a>
        ) : null}
      </div>
      {apple && google ? null : (
        <p>Coming to {apple ? 'Android' : 'iPhone'} too.</p>
      )}
    </div>
  );
};
