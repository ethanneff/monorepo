# Measuring revenue

How to see where people stop, and what they are worth. PostHog has what people do in the app, for those who said yes. RevenueCat has the money for everyone, because renewals, cancellations, and refunds happen while the app is closed.

## Keep RevenueCat and PostHog apart

RevenueCat offers to send its events to PostHog. **That stays off**, and PostHog's [RevenueCat source](https://posthog.com/docs/data-pipelines/sources/revenuecat) too. Both send the purchases of everyone, with [no way to leave out people who said no](https://www.revenuecat.com/docs/integrations/third-party-integrations/posthog), and the [privacy policy](../legal/privacy.md) promises them that PostHog hears nothing.

So a funnel in PostHog ends when the store says yes. For what comes after, such as the first payment and renewals, read RevenueCat's charts.

## Only people who said yes

Statistics are off until someone says yes on their first challenge's reward. What happened before waits in memory and is then sent all at once, so:

- Every step up to that reward has the time of the yes, a moment before `Application Installed`. Don't read how long they took, and don't put the install first in a funnel that has them.
- Someone who leaves before the reward, says no, or doesn't answer is never counted. The funnel starts with people who said yes, so its first steps look better than they are. For all installs, use the stores' own numbers and RevenueCat's charts.

## The events

Every event from the app also has `day_number`: calendar days since the first thing someone saved, starting at 0. Someone who stops during the first questions and comes back days later is still on day 0.

| Event                                                       | Properties                                                                                                                                 | When                                                                                      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `Application Installed`                                     |                                                                                                                                            | The yes to statistics. PostHog sends it                                                   |
| `onboarding_step_finished`                                  | `step`: `welcome`, `interests`, `comfort`, `pace`, `challenge`, `reminder`, `offer`                                                        | Someone moves on                                                                          |
| `challenge_finished`                                        | `category`, `challenge_id`, `source`: `first`, `daily`, `errand`, `extra`, `journey`                                                       | A challenge is done                                                                       |
| `challenge_swapped`                                         | `category`, `challenge_id`                                                                                                                 | It is changed for another                                                                 |
| `reflection_answered`                                       | `category`, `challenge_id`                                                                                                                 | "Did today feel longer?" is answered. The answer is not sent                              |
| `recap_viewed`, `recap_shared`                              | `active_days`                                                                                                                              | The weekly recap                                                                          |
| `offer_viewed`, `offer_closed`                              | `trigger`: `onboarding`, `feature`, `recap`. `feature`: what was tapped. `plan`, when it closes: the picked plan, or `none` without prices | The Oddquest+ offer                                                                       |
| `purchase_started`, `purchase_cancelled`, `purchase_failed` | `plan`, `trigger`                                                                                                                          | The buy button was tapped, the store's window was closed, or the store failed             |
| `purchase_pending`                                          | `plan`, `trigger`                                                                                                                          | A bank, a parent, or a cash payment has to say yes first. RevenueCat shows whether it did |
| `trial_started`, `purchase_finished`                        | `plan`, `trigger`                                                                                                                          | The store said yes                                                                        |
| `restore_finished`                                          | `plan`, or `none`                                                                                                                          | A restore ended                                                                           |
| `lapse_answered`                                            | `reason`: `price`, `unused`, `challenges`, `broken`, `curious`                                                                             | Someone says why they left                                                                |

## Read the funnel

Every app shares one PostHog project, so add the filter **App namespace = `com.ethanneff.mobile.stretch`**.

In PostHog, choose **Product analytics > New insight > Funnel** ([guide](https://posthog.com/docs/product-analytics/funnels)), and use the **Sequential** order. The date range covers every step, so end it late enough for the last one.

**1. From install to the offer.** Where people who said yes give up before they see a price. Window: 7 days.

`onboarding_step_finished` once for each step, filtered by `step` → `offer_viewed` with `trigger = onboarding`. Choose **Any order** for this one, because the first steps share one time.

**2. From the offer to the store.** Window: 1 day. Break it down by `trigger` or `plan`.

`offer_viewed` → `purchase_started` → `trial_started`

For the monthly plan, and for a yearly one after the trial was used, end with `purchase_finished`.

**3. From a trial to its first payment, and to a renewal.** In RevenueCat, for everyone: see the charts below.

**People who return.** Make a [retention insight](https://posthog.com/docs/product-analytics/retention) from `Application Installed` to `challenge_finished`, and read days 7 and 30.

## Numbers that decide what a customer is worth

RevenueCat has a ready chart for each of these. PostHog misses everyone who didn't say yes to statistics, so never work these out from it.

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
