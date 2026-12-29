#include <gtest/gtest.h>
#include "match.hpp"

namespace {
Reply offer(const View& v) {                      // a tiny test bot
  Reply r;
  r.bid = v.fair / kOne - 2;
  r.ask = v.fair / kOne + 3;
  return r;
}
}

TEST(Match, ShorterDelayGetsMoreTrades) {
  std::size_t quick = 0, slow = 0;
  for (int seed = 1; seed <= 20; ++seed) {
    Match m(seed, {{"Quick", 1, offer}, {"Slow", 3, offer}});
    m.finish();
    quick += m.fills(1).size();
    slow += m.fills(2).size();
  }
  EXPECT_GT(quick, slow);
}

TEST(Match, EveryShareBoughtWasSold) {
  Match m(17, {{"A", 2, offer}, {"B", 2, offer}});
  m.finish();
  Qty net = 0;
  for (int seat = 0; seat <= 2; ++seat)
    for (const Fill& f : m.fills(seat)) net += f.dir * f.qty;
  EXPECT_EQ(net, 0);
}

TEST(Match, SameSeedSameFingerprint) {
  Match a(17, {{"A", 2, offer}}), b(17, {{"A", 2, offer}});
  a.finish();
  b.finish();
  EXPECT_EQ(a.fingerprint(), b.fingerprint());
  EXPECT_EQ(a.curve(1), b.curve(1));
}
