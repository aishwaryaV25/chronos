#include <gtest/gtest.h>
#include "market.hpp"

TEST(Market, SameSeedSamePrices) {
  const Market a = make_market(17), b = make_market(17), c = make_market(18);
  ASSERT_EQ(a.fair.size(), std::size_t(kSteps + 1));
  EXPECT_EQ(a.fair, b.fair);
  EXPECT_NE(a.fair, c.fair);
}

TEST(Market, HasSomeSuddenJumps) {
  int jumps = 0;
  for (int seed = 1; seed <= 100; ++seed) {
    const Market m = make_market(seed);
    for (int t = 0; t < kSteps; ++t)
      if (std::abs(m.fair[t + 1] - m.fair[t]) > 4 * kOne) ++jumps;
  }
  EXPECT_GT(jumps, 500);                          // about 8 in each match
  EXPECT_LT(jumps, 1200);
}

TEST(Market, CrowdSendsSensibleOrders) {
  const Market m = make_market(17);
  int orders = 0;
  for (const CrowdOrder& c : m.crowd) {
    if (c.qty == 0) continue;
    ++orders;
    EXPECT_GE(c.qty, 10);
    EXPECT_LE(c.qty, 40);
  }
  EXPECT_GT(orders, 300);
  EXPECT_LT(orders, 450);
}
