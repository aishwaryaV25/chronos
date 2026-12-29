#include <gtest/gtest.h>
#include "luck.hpp"

TEST(Luck, TestingNineChangesNeedsAHigherBar) {
  EXPECT_NEAR(luck(20, 30), 0.049, 0.001);
  EXPECT_TRUE(holds_up(20, 30, 1));
  EXPECT_FALSE(holds_up(20, 30, 9));
  EXPECT_TRUE(holds_up(119, 200, 9));
  EXPECT_FALSE(holds_up(118, 200, 9));
}
