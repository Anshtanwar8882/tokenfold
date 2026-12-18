# How to tell whether the estimate helped

## North Star

Count distinct qualified accounts that book a cost review within 30 days of completing an estimate, grouped by the month of the estimate. A qualified account has a real recurring API workload, a person responsible for the bill and permission to follow up. Count one booking per account per cohort. A team might revisit pricing only at renewal. A booked review is a stronger signal of a decision than repeated page loads.

## Three inputs

1. **Qualified visits by channel.** Count visitors who reach the calculator from a relevant distribution link and begin editing. Exclude team testing and bots.
2. **Estimate completion rate.** Divide sessions that produce a valid, edited workload estimate by sessions that start editing. Exclude the preloaded sample.
3. **Review request rate.** Divide distinct completed estimates followed by an explicit request for a review by completed estimates. A request for a report email or price alert does not imply sales consent.

## First instrumentation

These are proposed events. Begin with editor started, estimate completed, report created, review requested and booking confirmed. Use a random, short-lived correlation ID and record channel, input mode and a broad savings band. Keep descriptions, contact fields, recovery keys, exact costs and workload details out of analytics. Reconcile bookings against the scheduling system with permission. Report the number of users at each step alongside percentages.

## When to change course

If fewer than three of the first 100 completed estimates generate a qualified booking after a full 30 days, pause distribution expansion. Compare high-savings cohorts with users below $50. If high-savings users finish but decline a review, test a private consultation option that requires no public report. If most visitors abandon input, simplify the first workload and measure completion before changing the offer.
