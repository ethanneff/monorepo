# Measuring revenue

How to follow someone from install to renewal in PostHog. The app counts what people do. RevenueCat reports the money, because renewals, cancellations, and refunds happen while the app is closed.

## Connect RevenueCat to PostHog

Only the owner of both accounts can do this, once. Do it before launch: until then, PostHog never hears about a renewal, a cancellation, or a refund.

The [privacy policy](../legal/privacy.md) says that RevenueCat sends purchases to PostHog for everyone, also with statistics off. Keep it that way.

1. In PostHog, open [Settings > Project](https://app.posthog.com/settings/project) and copy the **Project token** (also called the project API key). It starts with `phc_`. A personal API key is not needed.
2. In [RevenueCat](https://app.revenuecat.com), open the Stretch project, then **Integrations > PostHog**.
3. Paste the token into the **API key** field.
4. Choose the region **US**. The app sends its events there too.
5. Keep every default event name. The names below depend on it.
6. For sales, choose **gross revenue**, before the store's commission. The goal per install is before fees too.
7. Save.

To test it, paste the same token into the sandbox key field, buy with a store test account, and check two places:

- **RevenueCat:** open the customer, then the purchase in their history. It shows that PostHog received it.
- **PostHog:** open [Activity](https://app.posthog.com/activity/explore) and find `rc_trial_started_event`. Open its person: their `onboarding_step_finished` events must be there too. If they are two people, the link below is broken.

Then empty the sandbox field, so test purchases never count as revenue.

RevenueCat's guide: [Send RevenueCat events to PostHog](https://www.revenuecat.com/docs/integrations/third-party-integrations/posthog). PostHog also has a [RevenueCat source](https://posthog.com/docs/data-pipelines/sources/revenuecat), which copies tables instead. The funnels below don't need it.

### How the two are joined

There is nothing to set up. The app gives RevenueCat the person's PostHog ID as `$posthogUserId`, with or without an account, and again when they sign in or out. The code is `linkPurchases` in `shared/services/src/createServices.ts`.

Someone who never said yes to statistics is never linked. Someone who turns them off is unlinked, and the app sends PostHog nothing more. Their purchases still arrive from RevenueCat. Without an account, they look like a new person who never installed the app.

## Only people who said yes

Statistics are off until someone says yes on their first challenge's reward. What happened before waits in memory and is then sent all at once, so:

- Every step up to that reward has the time of the yes, a moment before `Application Installed`. Don't read how long they took, and don't put the install first in a funnel that has them.
- Someone who leaves before the reward, says no, or doesn't answer is never counted. The funnel starts with people who said yes, so its first steps look better than they are. For all installs, use the stores' own numbers and RevenueCat's charts.

## The events

Every event from the app also has `day_number`: calendar days since the first thing someone saved, starting at 0. Someone who stops during the first questions and comes back days later is still on day 0.

| Event                                                       | Properties                                                                                                                                 | When                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `Application Installed`                                     |                                                                                                                                            | The yes to statistics. PostHog sends it                                       |
| `onboarding_step_finished`                                  | `step`: `welcome`, `interests`, `comfort`, `pace`, `challenge`, `reminder`, `offer`                                                        | Someone moves on                                                              |
| `challenge_finished`                                        | `category`, `challenge_id`, `source`: `first`, `daily`, `extra`, `journey`                                                                 | A challenge is done                                                           |
| `challenge_swapped`                                         | `category`, `challenge_id`                                                                                                                 | It is changed for another                                                     |
| `reflection_answered`                                       | `category`, `challenge_id`                                                                                                                 | "Did today feel longer?" is answered. The answer is not sent                  |
| `recap_viewed`, `recap_shared`                              | `active_days`                                                                                                                              | The weekly recap                                                              |
| `offer_viewed`, `offer_closed`                              | `trigger`: `onboarding`, `feature`, `recap`. `feature`: what was tapped. `plan`, when it closes: the picked plan, or `none` without prices | The Stretch+ offer                                                            |
| `purchase_started`, `purchase_cancelled`, `purchase_failed` | `plan`, `trigger`                                                                                                                          | The buy button was tapped, the store's window was closed, or the store failed |
| `trial_started`, `purchase_finished`                        | `plan`, `trigger`                                                                                                                          | The store said yes                                                            |
| `restore_finished`                                          | `plan`, or `none`                                                                                                                          | A restore ended                                                               |
| `lapse_answered`                                            | `reason`: `price`, `unused`, `challenges`, `broken`, `curious`                                                                             | Someone says why they left                                                    |

From RevenueCat, with the amount in `revenue`:

| Event                       | Meaning                                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `rc_trial_started_event`    | A trial began                                                                                            |
| `rc_trial_cancelled_event`  | Renewal was turned off during the trial                                                                  |
| `rc_trial_converted_event`  | The first payment after a trial                                                                          |
| `rc_initial_purchase_event` | The first payment without a trial: a monthly plan, or a yearly one for someone who used the trial before |
| `rc_renewal_event`          | A later payment. Also someone who comes back after leaving                                               |
| `rc_cancellation_event`     | Renewal was turned off, or a refund when `cancel_reason` is `CUSTOMER_SUPPORT`                           |
| `rc_expiration_event`       | Stretch+ ended                                                                                           |

## Read the funnel

Every app shares one PostHog project. Add the filter **App namespace = `com.ethanneff.mobile.stretch`** to each step that comes from the app, not to the whole funnel: events from RevenueCat don't have it. Once a second app is connected, also filter RevenueCat's steps by `app_id`.

In PostHog, choose **Product analytics > New insight > Funnel** ([guide](https://posthog.com/docs/product-analytics/funnels)), and use the **Sequential** order. The date range covers every step, so end it late enough for the last one.

**1. From install to the offer.** Where people who said yes give up before they see a price. Window: 7 days.

`onboarding_step_finished` once for each step, filtered by `step` → `offer_viewed` with `trigger = onboarding`. Choose **Any order** for this one, because the first steps share one time.

**2. From the offer to a payment.** Window: 45 days, because a trial takes 14. Break it down by `trigger`.

`offer_viewed` → `purchase_started` → `rc_trial_started_event` → `rc_trial_converted_event`

For plans without a trial, end with `rc_initial_purchase_event` instead of the last two.

**3. From install to renewal, yearly.** Window: 400 days.

`Application Installed` → `rc_trial_started_event` → `rc_trial_converted_event` → `rc_renewal_event`

**4. From install to renewal, monthly.** Filter RevenueCat's steps by the monthly `product_id`. Window: 65 days, for a purchase in the first month and its renewal.

`Application Installed` → `rc_initial_purchase_event` → `rc_renewal_event`

**People who return.** Make a [retention insight](https://posthog.com/docs/product-analytics/retention) from `Application Installed` to `challenge_finished`, and read days 7 and 30.

## Numbers that decide what a customer is worth

RevenueCat has a ready chart for each of these. Use the charts for money and PostHog for where people stop, because PostHog misses everyone who didn't say yes to statistics.

| Number                                     | Where in RevenueCat's charts                                                                                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installs that start a trial or buy         | [Initial conversion](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/initial-conversion-chart)                                                       |
| Installs that become paying                | [Conversion to paying](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/conversion-to-paying-chart)                                                   |
| Trials that become paid                    | [Trial conversion rate](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/trial-conversion-rate-chart)                                                 |
| Share of yearly plans                      | [Paid subscriptions](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/new-paid-subscriptions-chart), by product                                       |
| Renewals, by month or year                 | [Subscription retention](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/subscription-retention-chart), by product                                   |
| Refunds                                    | [Refund rate](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/refund-rate-chart)                                                                     |
| Revenue per install by day 60              | [Realized LTV per customer](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/realized-ltv-per-customer-chart)                                         |
| Revenue per paying customer over 24 months | [Realized LTV per paying customer](https://www.revenuecat.com/docs/dashboard-and-metrics/charts/realized-ltv-per-paying-customer-chart). Take off the store's fee |

Why people leave is in PostHog: a trend of `lapse_answered`, by `reason`.

## Add an event

Add it to `Events` in `src/services.types.ts`. Type checking then asks for its words in `src/analytics.ts`. Anything else is sent as `unknown`, so a note can't leave the phone by mistake.
