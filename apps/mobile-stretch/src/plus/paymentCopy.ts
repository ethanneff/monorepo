import { getLastDay, type Payment } from '@/rules/payment';
import { formatDay } from '@/ui/formatDay';
import { storeName } from './storeName';

type Copy = {
  lead: string;
  /** What happens if it never goes through. */
  otherwise?: string;
  /** The plan until then, for You. */
  plan: string;
  /** What it waits for, under the title. */
  short: string;
};

export const PAYMENT_TITLE = 'Your payment is on its way';

/** What to say about a payment while it waits. */
export const getPaymentCopy = (payment: Payment): Copy =>
  payment.isPaid
    ? {
        lead: `Thank you. Your purchase went through, and ${storeName} still has to confirm it. There’s no need to buy again.`,
        plan: `Free until ${storeName} confirms your payment`,
        short: `Stretch+ opens by itself once ${storeName} confirms it`,
      }
    : {
        lead: `It’s waiting to be approved, by your bank or a parent for example. Once ${storeName} has it, Stretch+ opens by itself. There’s no need to pay again.`,
        otherwise: `If it isn’t approved, you can choose a plan again after ${formatDay(getLastDay(payment))}.`,
        plan: 'Free until your payment is approved',
        short: 'Stretch+ opens by itself once it’s approved',
      };
