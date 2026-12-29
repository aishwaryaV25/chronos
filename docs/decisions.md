# Design decisions

1. One engine file is used everywhere: website, server, league and tests.
   Otherwise a score could differ depending on who worked it out.
2. Prices, shares and money are whole numbers. The fair price is stored in 1/256 ticks.
   Decimals can round differently on different machines, and then replays break.
3. The whole market is drawn from a number, the seed, before anyone trades.
   Otherwise changing your bot would also change the market, and "what if" would mean nothing.
4. Bots get no clock, no random numbers and no network.
   With any of them, the same bot could play the same match in two ways.
5. The engine knows nothing about the website or files.
   That is why it can be tested on its own and run in a browser.
6. Matches run in a worker, never on the page itself.
   Two thousand reruns on the page would freeze it.
7. There are no accounts. The database (Neon) keeps only what a visitor publishes.
   A secret cookie marks which bot is yours; only its hash is stored.
8. Every shared link carries a fingerprint, so a replay can be checked.
   Without it, nobody would notice that an engine change broke old links.

Added for the online version:

9. A browser never sends a score. It sends a bot, and the server plays the match again.
   Anything a browser claims can be made up; a deterministic match cannot.
10. The league's 100 markets are secret until the day is over, but their SHA-256 seal is public at once.
    Secret markets stop people tuning for them. The seal stops us from swapping them.
11. A place in the league says whether it is more than luck.
    Two bots play the same 100 markets, so we can count wins, not just compare averages.
12. A new day starts with its first visitor, not with a scheduled job.
    Nothing runs, and nothing can fail, when nobody is there.
13. The AI coach gets facts worked out by the server, and an answer with any other number is thrown away.

Added with traps and causes:

14. A market can also be a list of events. The normal market is turned into the same list, so there is only one way to play.
    A test takes 50 markets apart, puts them back together and compares fingerprints.
15. The smallest market is found by dropping the smallest events first.
    Going through them by time gave answers more than twice as long in our trials.
16. "What really cost you" plays the match again instead of adding up trades.
    A loss often shows up long after the orders that caused it.
17. Those numbers are about one match, and the page says so. Advice for other matches still has to pass the luck check.
18. A trap needs somebody who makes money in it, not just somebody who survives.
    A bot that never trades survives everything, so surviving proves nothing.
19. Only the 40 newest traps are played, with 3 for each visitor. Otherwise the work would grow without end.
