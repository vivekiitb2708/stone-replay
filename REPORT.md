# Does FX timing survive transaction costs?

January 2010 through December 2025 · 192 monthly marks · 191 intervals · ₹100 initial value

| Strategy | Gross return | 10 bps | 50 bps | Max drawdown at 10 bps | Trades |
|---|---:|---:|---:|---:|---:|
| Moving average | 37.14% | 31.49% | 11.10% | 8.17% | 42 |
| Momentum | 58.17% | 53.49% | 36.09% | 8.64% | 30 |
| Hold USD | 96.18% | 95.79% | 94.22% | 6.86% | 2 |
| INR cash | 0% | 0% | 0% | 0% | 0 |

Holding USD led even with zero friction. Raising one-way costs from 10 to 50 basis points cut the moving average return by approximately 20.39 percentage points. Momentum lost about 17.40 points. Turnover explains why the passive rule was less sensitive. This is one descriptive sample with no independent holdout or statistical significance claim.

## Data and method

[Source snapshot](https://github.com/datasets/exchange-rates/tree/62f45786d32df405381c68cd7f317269bad4d6ac) · [Package metadata](https://github.com/datasets/exchange-rates/blob/62f45786d32df405381c68cd7f317269bad4d6ac/datapackage.json) · [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/)

The local CSV contains India's monthly INR per USD observations from data/monthly.csv, January 2000 through December 2025. The dataset publisher identifies Federal Reserve H.10 as the source. Earlier observations provide warm-up. The original benchmark contribution is the scenario design and computed paths. The underlying rates are third-party data. Tests pin the CSV digest and check monthly continuity.

At month t, use only rates through t−1. Moving average holds USD if the prior rate exceeds the mean of the last six observations. Momentum holds USD if the prior rate exceeds the rate six months before it. Otherwise hold INR. A switch multiplies wealth by 1 − cost/10000. A USD interval then multiplies it by the next rate divided by the current rate. Liquidate any remaining USD at the end and pay the exit cost. The exported position is exposure over the interval ending at that mark. The initial row is pre-trade.

Annualized growth equals the final wealth ratio raised to 12 divided by the number of intervals, minus one. Drawdown measures the largest percentage decline from a running monthly peak. Run node benchmark.mjs to regenerate the table inputs and node --test test.mjs to compare with results/reference.json.

Monthly averages approximate execution. Actual quotes, spreads, fill timing, liquidity, interest on both currencies, taxes and intramonth drawdowns could change results. Costs are scenario inputs without broker calibration. No live performance, trading recommendation or customer validation is implied.

## v0.7 cross-market replication

Same date range, six-month lookback, 10 bps per conversion. Cells show cumulative return and annualized Sharpe, measured in each local currency.

| Local currency | Moving average | Momentum | Hold USD |
|---|---:|---:|---:|
| INR | 31.49% / 0.44 | 53.49% / 0.59 | 95.79% / 0.82 |
| JPY | 25.07% / 0.26 | 23.33% / 0.25 | 70.80% / 0.48 |
| CAD | 0.05% / 0.02 | 2.59% / 0.06 | 31.90% / 0.34 |

The same pinned source supplies India, Japan and Canada. Join these country rows on month, retaining local units per dollar. The dataset has 312 dates and 936 rates. The INR column reproduces the original series. Each experiment uses its own local cash baseline. The three markets share USD exposure and dates, so this is a sensitivity check with correlated samples. It does not simulate a combined portfolio.

Volatility is the sample standard deviation of simple monthly wealth returns multiplied by √12. Annualized Sharpe is the arithmetic mean of monthly returns divided by their sample standard deviation, multiplied by √12, with zero risk-free rate. This scaling ignores serial correlation. Near-zero deviation (at most 1e-12) gives a null Sharpe displayed as a dash. The downloadable HTML report contains all four paths even when the dashboard hides one. Use browser print to create a PDF.
