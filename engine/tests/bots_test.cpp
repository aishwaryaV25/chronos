#include <gtest/gtest.h>
#include "bots.hpp"

namespace {
View at(Tick fair, Qty position = 0, std::int64_t flow = 0) {
  View v;
  v.fair = fair * kOne;
  v.position = position;
  v.flow = flow;
  return v;
}
}

TEST(Bots, SteadyNeverMovesItsCentre) {
  EXPECT_EQ(steady(at(100)).bid, 97);
  EXPECT_EQ(steady(at(100)).ask, 103);
  EXPECT_EQ(steady(at(100, 300)).bid, 97);
}

TEST(Bots, StoikovLowersPricesWhenItHoldsTooMuch) {
  EXPECT_LT(*stoikov(at(100, 200)).ask, *stoikov(at(100)).ask);
  EXPECT_GT(*stoikov(at(100, -200)).bid, *stoikov(at(100)).bid);
}

TEST(Bots, PressureFollowsTheFlow) {
  EXPECT_GT(*pressure()(at(100, 0, kOne)).bid, *pressure()(at(100)).bid);
}

TEST(Bots, PatientKeepsAnOrderThatIsOneTickWrong) {
  EXPECT_EQ(patient()(at(100)).keep_within, 1);
  EXPECT_EQ(pressure()(at(100)).keep_within, 0);
}
