# Privacy labels

What to answer in App Store Connect and in Google Play. It has to match `legal/privacy.md`, `app.json`, and the app.

## Apple

Data used to track you: none.

| Data                                      | Linked to the person | Why               | Where it comes from                       |
| ----------------------------------------- | -------------------- | ----------------- | ----------------------------------------- |
| Email address                             | Yes                  | App functionality | Signing in, optional                      |
| Other user content (blocks, steps, ticks) | Yes                  | App functionality | The backup, only after signing in         |
| Health: sleep, tooth and skin care ticks  | Yes                  | App functionality | The backup, only after signing in         |
| Fitness: exercise ticks                   | Yes                  | App functionality | The backup, only after signing in         |
| User ID                                   | Yes                  | App functionality | The account, and RevenueCat               |
| Purchase history                          | Yes                  | App functionality | RevenueCat, once the store is switched on |

The app reads nothing from Apple Health and asks for no measurements. Health and Fitness are still named, because a ticked step such as “Stand up from a chair, 10 times” or “Go to bed when you’re sleepy” says what someone did for their body.

## Google Play

- Collected: email address, user IDs, other user-generated content, health info, fitness info, purchase history. All optional but purchase history, all for app functionality.
- Shared: nothing. Supabase, Resend, and RevenueCat work for us.
- Encrypted in transit: yes.
- People can ask for deletion: yes, in the app and at https://eneff.com/bestdayyet/delete-account

## Age rating

Everything is “none” in Apple’s questions. Health or wellness topics: yes, general advice with sources. Made for children: no.

| Store  | Expected |
| ------ | -------- |
| Apple  | 4+       |
| Google | Everyone |
