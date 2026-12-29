# Design decisions

1. One engine file is used everywhere: website, league and tests.
2. Prices, shares and money are whole numbers. The fair price is stored in 1/256 ticks.
3. The whole market is drawn from a number, the seed, before anyone trades.
4. Bots get no clock, no random numbers and no network.
5. The engine knows nothing about the website or files.
6. Matches run in a worker, never on the page itself.
7. There are no accounts and no database.
8. Every shared link carries a fingerprint, so a replay can be checked.
