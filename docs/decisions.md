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
7. You can play without an account. The database (Neon) keeps only what a visitor publishes.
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

Added with missions, accounts and classes:

20. A mission is graded in at least 100 markets, and its goal comes from playing all 2,520 bots the settings can make.
    A goal chosen by feel would be too easy, impossible, or a matter of luck.
21. A code bot can return `keep: 1` to hold its place in the queue. Without it, code would do worse than the sliders.
22. Signing in needs Google or GitHub, so there are no passwords to lose. The users and sessions are in our own database.
    We keep no photo, no network address and no key to anyone's Google or GitHub.
23. Two sign-ins with the same email address are one account only if both sides have checked the address.
    Otherwise someone could take over an account by typing in another person's address.
24. What a guest made moves into the account at the first sign-in. The server does this inside the sign-in itself, so no page can ask for it.
25. The browser says a mission is passed, and the server plays every market again before it believes that.
26. Signed-in people have their own request limits. A whole class often shares one network address.
27. Signing out clears the finished missions from the browser, because school computers are shared.
28. Members of a class see each other's progress, and the page says so before they join. A public page is off until its owner switches it on.
29. The database address is also the source of the secret that signs cookies, unless `BETTER_AUTH_SECRET` is set.
    Anyone who has the address can read the sessions anyway. Changing the database password signs everyone out.
