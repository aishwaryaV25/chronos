#include <gtest/gtest.h>
#include "book.hpp"

TEST(Book, KeepsBestPriceFirstAndOldestFirst) {
  Book book;
  std::vector<Trade> trades;
  book.add(1, Side::Buy, Kind::Limit, 99, 10, trades);
  const OrderId a = book.add(2, Side::Buy, Kind::Limit, 100, 10, trades);
  const OrderId b = book.add(3, Side::Buy, Kind::Limit, 100, 10, trades);
  EXPECT_EQ(book.best_bid(), 100);
  EXPECT_FALSE(book.best_ask().has_value());

  const auto line = book.waiting(Side::Buy);
  ASSERT_EQ(line.size(), 3u);
  EXPECT_EQ(line[0].id, a);
  EXPECT_EQ(line[1].id, b);
}
