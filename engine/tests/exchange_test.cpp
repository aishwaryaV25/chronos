#include <gtest/gtest.h>
#include <cstdio>
#include "exchange.hpp"
#include "fake_disk.hpp"

TEST(Exchange, RemembersEverythingAfterARestart) {
  const std::string path = testing::TempDir() + "chronos_test.log";
  std::remove(path.c_str());
  std::uint64_t before = 0;
  {
    FileDisk disk(path);
    Exchange exchange(disk);
    exchange.submit({Command::Add, 1, Side::Sell, Kind::Limit, 100, 10});
    exchange.submit({Command::Add, 2, Side::Buy, Kind::Limit, 100, 4});
    EXPECT_EQ(exchange.confirm(), 2u);
    before = exchange.fingerprint();
  }
  FileDisk disk(path);
  Exchange exchange(disk);
  EXPECT_EQ(exchange.confirmed(), 2u);
  EXPECT_EQ(exchange.fingerprint(), before);
  EXPECT_EQ(exchange.book().waiting(Side::Sell)[0].left, 6);
}

namespace {
Command random_command(Rng& rng, int sent) {
  if (rng.chance(200)) return {Command::Cancel, 0, {}, {}, 0, 0, OrderId(rng.range(1, sent + 1))};
  return {Command::Add, Seat(rng.range(1, 4)), rng.chance(500) ? Side::Buy : Side::Sell,
          rng.chance(100) ? Kind::Market : Kind::Limit, rng.range(95, 105), rng.range(1, 50)};
}
}

TEST(Crash, ConfirmedCommandsAlwaysSurvive) {
  for (std::uint64_t seed = 1; seed <= 10000; ++seed) {
    Rng rng{seed};
    FakeDisk disk;
    std::vector<Command> sent;
    std::size_t confirmed = 0;
    {
      Exchange exchange(disk);
      const int n = int(rng.range(1, 60));
      for (int i = 0; i < n; ++i) {
        sent.push_back(random_command(rng, i));
        exchange.submit(sent.back());
        if (rng.chance(300)) confirmed = exchange.confirm();
      }
    }
    disk.lose_power(rng);

    Exchange again(disk);                         // start up again
    ASSERT_GE(again.confirmed(), confirmed) << "lost a confirmed command, seed " << seed;
    ASSERT_LE(again.confirmed(), sent.size());

    FakeDisk clean;                               // the same commands, with no crash
    Exchange expected(clean);
    for (std::size_t i = 0; i < again.confirmed(); ++i) expected.submit(sent[i]);
    ASSERT_EQ(again.fingerprint(), expected.fingerprint()) << "seed " << seed;
  }
}

TEST(Crash, DamageInTheMiddleStopsTheStart) {
  FakeDisk disk;
  {
    Exchange exchange(disk);
    for (int i = 0; i < 5; ++i) exchange.submit({Command::Add, 1, Side::Buy, Kind::Limit, 100, 1});
    exchange.confirm();
  }
  disk.damage(2 * record::kSize + 10);
  EXPECT_THROW(Exchange{disk}, std::runtime_error);
}

// Without cutting off the torn record, everything saved after it could never be read again.
TEST(Crash, OrdersConfirmedAfterACrashSurviveTheNextRestart) {
  for (std::uint64_t seed = 1; seed <= 2000; ++seed) {
    Rng rng{seed};
    FakeDisk disk;
    {
      Exchange exchange(disk);
      for (int i = 0; i < 5; ++i) exchange.submit(random_command(rng, i));
    }
    disk.lose_power(rng);
    std::size_t confirmed = 0;
    std::uint64_t before = 0;
    {
      Exchange second(disk);
      for (int i = 0; i < 5; ++i) second.submit(random_command(rng, i));
      confirmed = second.confirm();
      before = second.fingerprint();
    }
    Exchange third(disk);
    ASSERT_EQ(third.confirmed(), confirmed) << "seed " << seed;
    ASSERT_EQ(third.fingerprint(), before) << "seed " << seed;
  }
}

// A restart may find records that were written but never confirmed. Once it counts them as
// confirmed, they must really be on the disk.
TEST(Crash, WhatARestartConfirmsIsReallySaved) {
  Rng rng{1};
  FakeDisk disk;
  { Exchange first(disk); first.submit(random_command(rng, 0)); }   // the program dies, the power stays on
  std::size_t confirmed = 0;
  { Exchange second(disk); confirmed = second.confirmed(); }
  EXPECT_EQ(confirmed, 1u);
  for (int i = 0; i < 20; ++i) disk.lose_power(rng);
  Exchange third(disk);
  EXPECT_GE(third.confirmed(), confirmed);
}
