#include <gtest/gtest.h>
#include "slow_book.hpp"

TEST(SlowBook, CheapestSellerTradesFirstThenOldest) {
  SlowBook book;
  std::vector<Trade> trades;
  book.add(1, Side::Sell, Kind::Limit, 102, 10, trades);
  const OrderId first  = book.add(2, Side::Sell, Kind::Limit, 101, 10, trades);
  const OrderId second = book.add(3, Side::Sell, Kind::Limit, 101, 10, trades);
  EXPECT_TRUE(trades.empty());

  book.add(4, Side::Buy, Kind::Limit, 101, 15, trades);
  ASSERT_EQ(trades.size(), 2u);
  EXPECT_EQ(trades[0].maker, first);
  EXPECT_EQ(trades[0].qty, 10);
  EXPECT_EQ(trades[1].maker, second);
  EXPECT_EQ(trades[1].qty, 5);
  EXPECT_EQ(trades[1].price, 101);
}
