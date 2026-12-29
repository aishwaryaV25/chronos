#include <gtest/gtest.h>
#include "types.hpp"

TEST(Types, OppositeSideFlips) {
  EXPECT_EQ(opposite(Side::Buy), Side::Sell);
  EXPECT_EQ(opposite(Side::Sell), Side::Buy);
}
