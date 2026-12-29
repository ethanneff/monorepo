type Template = (appName: string) => { html: string; subject: string };

export const templates = new Map<string, Template>([
  [
    'welcome',
    (appName) => ({
      html: `<p>Welcome to ${appName}. Your account is ready.</p>`,
      subject: `Welcome to ${appName}`,
    }),
  ],
]);
