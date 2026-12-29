#include <gtest/gtest.h>
#include "rng.hpp"

TEST(Rng, GivesTheSameNumbersEverywhere) {
  Rng rng{1};
  EXPECT_EQ(rng.next(), 10451216379200822465ull);
  EXPECT_EQ(rng.next(), 13757245211066428519ull);
}

TEST(Rng, StaysInsideTheRange) {
  Rng rng{7};
  bool saw_low = false, saw_high = false;
  for (int i = 0; i < 10000; ++i) {
    const auto x = rng.range(-3, 3);
    ASSERT_GE(x, -3);
    ASSERT_LE(x, 3);
    saw_low |= x == -3;
    saw_high |= x == 3;
  }
  EXPECT_TRUE(saw_low && saw_high);
}
