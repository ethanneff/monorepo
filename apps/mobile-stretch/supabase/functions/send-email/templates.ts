type Template = { html: string; subject: string };

export const templates = new Map<string, Template>([
  [
    'welcome',
    {
      html: '<p>Welcome to Stretch. Your first challenge is ready in the app.</p>',
      subject: 'Welcome to Stretch',
    },
  ],
]);
