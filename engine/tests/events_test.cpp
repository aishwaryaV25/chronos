#include <gtest/gtest.h>
#include "bots.hpp"
#include "events.hpp"

TEST(Events, AMarketSurvivesBeingTakenApart) {
  for (int seed = 1; seed <= 50; ++seed) {
    Match a(seed, table(tunable({}))), b(market_from(events_of(make_market(seed))), table(tunable({})));
    a.finish();
    b.finish();
    EXPECT_EQ(a.fingerprint(), b.fingerprint());
    EXPECT_EQ(a.curve(1), b.curve(1));
  }
}

TEST(Events, NothingHappensInAnEmptyMarket) {
  Match m(market_from({}), table(tunable({})));
  m.finish();
  for (int seat = 0; seat <= 6; ++seat) EXPECT_TRUE(m.fills(seat).empty());
}

TEST(Events, ImpossibleStepsAreIgnored) {
  const Market m = market_from({{-1, Event::Price, 5}, {kSteps, Event::Buys, 10}});
  EXPECT_TRUE(events_of(m).empty());
}

TEST(SitOut, ChangesNothingBeforeItStarts) {
  Match a(17, table(tunable({}))), b(17, table(tunable({})));
  b.sit_out(1, 310, 320);
  a.finish();
  b.finish();
  for (int t = 0; t <= 310; ++t) ASSERT_EQ(a.curve(1)[t], b.curve(1)[t]);
  EXPECT_NE(a.curve(1).back(), b.curve(1).back());
}

TEST(SitOut, ABotThatSitsOutNeverTrades) {
  for (int seat = 1; seat <= 6; ++seat) {
    Match m(17, table(tunable({})));
    m.sit_out(seat, 0, kSteps);
    m.finish();
    EXPECT_TRUE(m.fills(seat).empty());
  }
}

TEST(SitOut, AnEmptyWindowChangesNothing) {
  Match a(17, table(tunable({}))), b(17, table(tunable({})));
  b.sit_out(1, 100, 100);
  a.finish();
  b.finish();
  EXPECT_EQ(a.fingerprint(), b.fingerprint());
}
