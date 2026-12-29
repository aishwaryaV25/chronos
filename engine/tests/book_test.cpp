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

TEST(Book, SweepsSeveralPricesAndLeavesTheRestWaiting) {
  Book book;
  std::vector<Trade> trades;
  book.add(1, Side::Sell, Kind::Limit, 101, 10, trades);
  book.add(1, Side::Sell, Kind::Limit, 102, 10, trades);
  book.add(1, Side::Sell, Kind::Limit, 105, 10, trades);

  book.add(2, Side::Buy, Kind::Limit, 103, 30, trades);
  ASSERT_EQ(trades.size(), 2u);
  EXPECT_EQ(trades[0].price, 101);
  EXPECT_EQ(trades[1].price, 102);
  EXPECT_EQ(book.best_bid(), 103);                // 10 shares left, now waiting
  EXPECT_EQ(book.waiting(Side::Buy)[0].left, 10);
  EXPECT_EQ(book.best_ask(), 105);
}

TEST(Book, MarketOrderDropsWhatItCannotTrade) {
  Book book;
  std::vector<Trade> trades;
  book.add(1, Side::Sell, Kind::Limit, 101, 10, trades);
  book.add(2, Side::Buy, Kind::Market, 0, 25, trades);
  ASSERT_EQ(trades.size(), 1u);
  EXPECT_FALSE(book.best_bid().has_value());
}

TEST(Book, CancelRemovesTheOrderOnce) {
  Book book;
  std::vector<Trade> trades;
  const OrderId id = book.add(1, Side::Buy, Kind::Limit, 100, 10, trades);
  EXPECT_TRUE(book.cancel(id));
  EXPECT_FALSE(book.cancel(id));
  EXPECT_FALSE(book.best_bid().has_value());
}

TEST(Book, OnlyASmallerSizeKeepsItsPlace) {
  Book book;
  std::vector<Trade> trades;
  const OrderId a = book.add(1, Side::Buy, Kind::Limit, 100, 10, trades);
  const OrderId b = book.add(2, Side::Buy, Kind::Limit, 100, 10, trades);
  book.change(a, 100, 5, trades);
  EXPECT_EQ(book.waiting(Side::Buy)[0].id, a);    // smaller: still first
  book.change(a, 100, 20, trades);
  EXPECT_EQ(book.waiting(Side::Buy)[0].id, b);    // bigger: sent to the back
}

TEST(Book, NobodyTradesWithThemselves) {
  Book book;
  std::vector<Trade> trades;
  book.add(1, Side::Sell, Kind::Limit, 100, 10, trades);
  book.add(1, Side::Buy, Kind::Limit, 100, 10, trades);
  EXPECT_TRUE(trades.empty());
  EXPECT_EQ(book.best_ask(), 100);                // the waiting order stays
  EXPECT_FALSE(book.best_bid().has_value());      // the new one is dropped
}

TEST(Book, AnOrderNeedsAtLeastOneShare) {
  for (const Qty qty : {Qty(0), Qty(-5)}) {
    Book book;
    std::vector<Trade> trades;
    book.add(1, Side::Sell, Kind::Limit, 100, qty, trades);
    EXPECT_FALSE(book.best_ask().has_value());
    book.add(2, Side::Buy, Kind::Limit, 100, 10, trades);
    EXPECT_TRUE(trades.empty());
  }
}
