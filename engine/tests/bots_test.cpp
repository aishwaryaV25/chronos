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

TEST(Bots, RacerBuysOnlyWhenAPriceIsOld) {
  View v = at(100);
  v.best_ask = 99;
  EXPECT_FALSE(racer(v).take.has_value());
  v.best_ask = 96;
  EXPECT_EQ(racer(v).take, Side::Buy);
}

TEST(Bots, SpeedPaysAndIgnoringRiskDoesNot) {
  double steady_points = 0, racer_points = 0;
  for (int seed = 1; seed <= 200; ++seed) {
    Match m(seed, table(tunable(Settings{})));
    m.finish();
    steady_points += m.points(2);
    racer_points += m.points(6);
  }
  EXPECT_GT(racer_points / 200, 20);
  EXPECT_LT(steady_points / 200, 10);
}
