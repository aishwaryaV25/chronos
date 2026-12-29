#include <gtest/gtest.h>
#include "autopsy.hpp"
#include "bots.hpp"

TEST(Autopsy, ThePartsAlwaysAddUpExactly) {
  for (int seed = 1; seed <= 500; ++seed) {
    Match m(seed, table(tunable(Settings{})));
    m.finish();
    for (int seat = 1; seat <= 6; ++seat)
      ASSERT_EQ(explain(m, seat).total, m.curve(seat).back()) << "seed " << seed;
  }
}
