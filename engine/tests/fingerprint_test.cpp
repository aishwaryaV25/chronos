#include <gtest/gtest.h>
#include "fingerprint.hpp"

TEST(Fingerprint, SameTradesSameNumberAndAnyChangeShows) {
  const Trade trade{2, 1, 4, 3, Side::Buy, 100, 10};
  Trade other = trade;
  other.qty = 11;
  Fingerprint a, b, c;
  a.add(trade);
  b.add(trade);
  c.add(other);
  EXPECT_EQ(a.value(), b.value());
  EXPECT_NE(a.value(), c.value());
}
