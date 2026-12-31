// What to say when a typed number is wrong. Each names the likely slip and never gives the answer. Pure.
const MISSES = {
  4: [
    [10.83, 'That looks like 13 out of 120. The 13 counts settled refund events, and one order can have several. What does one row of this KPI stand for?', 0.05],
    [[9, 13, 120], 'That is a count from the table. The question asks what share of the completed orders.'],
    [[0.075, 0.108], 'That is a fraction. Write the share as a percentage.'],
    [92.5, 'That is the share of orders with no refund.', 0.05]
  ],
  7: [
    [36, 'That averages five records with the blanks read as zero. The question asks for the total of the amounts you know.'],
    [60, 'That is the average of the known amounts. The question asks for their total.'],
    [[2, 3, 5], 'That counts records. Add up the rupee amounts instead.']
  ],
  8: [
    [3, 'That is West’s rate. The question asks for North.'],
    [12, 'That is how many North orders were refunded. A rate divides it by something.'],
    [[0.05, 0.03], 'That is a fraction. Write the rate as a percentage.'],
    [[2, 2.0], 'That is the gap between the regions. The question asks for North’s own rate.']
  ],
  9: [
    [12, 'That is the difference in refunded orders. The question is about the rate, so divide each week by its own completed orders first.'],
    [6, 'That is one week’s rate. The question asks how far the rate moved between the weeks.'],
    [25, 'That is how much the refund count grew. The question is about the rate, in percentage points.']
  ],
  10: [
    [9, 'That reads both times as the same day. Check which day each one happened on.'],
    [11, 'That is how far past the 4 hour target it is. The question is how far behind the data is.'],
    [[33, 39], 'That counts a whole extra day. Count the hours from the load to the review once.']
  ],
  11: [
    [8, 'That is the store side of the split. The question asks about online.'],
    [10, 'That splits the 20 evenly. Look at how the refunds are spread between the two channels.'],
    [[60, 0.6], 'That is online’s share of all refunds. The question asks how many of the 20.'],
    [[120, 80, 200], 'That is a count of all refunds in the table. Only 20 will be read.']
  ],
  15: [
    [0.024, 'That is a fraction. Write the share as a percentage.', 0.0005],
    [[41.67, 4166.67], 'The two amounts look to be upside down.', 0.05],
    [97.6, 'That is the share that was not refunded.'],
    [[12000, 500000], 'That is one of the two amounts. The question asks for one as a share of the other.']
  ],
  16: [
    [11, 'That is how many IDs are invalid. The rule is written as a rate.'],
    [0.0055, 'That is a fraction. Write the rate as a percentage.', 0.0001],
    [99.45, 'That is the share of IDs that passed.', 0.001],
    [0.5, 'That is the limit in the rule, not today’s rate.', 0.001]
  ],
  17: [
    [[250, 150], 'That is only one of the late refunds. Check which others settled before the cutoff.'],
    [[1, 2], 'That counts late refunds. The question asks how many rupees March goes up.']
  ]
};

export const PLAIN_MISS = 'That does not match the data yet. Check which rows belong, and what goes on each side of the sum.';

// value is the number read from what was typed, or NaN when it is not a number.
export function missFor(n, value) {
  if (!Number.isFinite(value)) return 'Type it as a number, such as 14 or 3.5.';
  const found = (MISSES[n] ?? []).find(([targets, , slack = 0.005]) => [targets].flat().some(target => Math.abs(value - target) <= slack));
  return found ? found[1] : PLAIN_MISS;
}
export const MISS_DAYS = Object.freeze(Object.keys(MISSES).map(Number));
