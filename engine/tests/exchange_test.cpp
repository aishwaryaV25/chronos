#include <gtest/gtest.h>
#include <cstdio>
#include "exchange.hpp"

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
