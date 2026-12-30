type Copy = { action: string; body: string; lead: string; title: string };

/** Why Oddquest stays closed, and what to do about it. */
export const getAgeText = (
  answer: 'minor' | 'unverified',
  isAndroid: boolean,
): Copy => {
  if (answer === 'unverified') {
    return {
      action: 'Open Google Play',
      body: 'Oddquest only hears whether you are an adult. It doesn’t keep your age or send it to anyone.',
      lead: 'The law where you live has Google Play check people’s age before they use an app. Do that in Google Play, then come back.',
      title: 'Google Play needs your age first',
    };
  }

  return {
    action: 'Check again',
    body: isAndroid
      ? 'If that’s wrong, correct your birthday in your Google Account, then check again.'
      : 'If that’s wrong, correct your birthday in Settings, under your name, then check again.',
    lead: `${isAndroid ? 'Google Play' : 'Apple'} says that the person using this phone is under 18.`,
    title: 'Oddquest is for adults',
  };
};
