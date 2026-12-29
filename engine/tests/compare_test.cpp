#include <gtest/gtest.h>
#include <random>
#include "book.hpp"
#include "slow_book.hpp"

// Give both engines the same random orders. They must agree after every one.
TEST(Compare, FastAndSlowEnginesAgree) {
  for (unsigned seed = 1; seed <= 1000; ++seed) {
    std::mt19937_64 random(seed);
    auto pick = [&](int lo, int hi) { return lo + int(random() % unsigned(hi - lo + 1)); };
    Book fast;
    SlowBook slow;
    OrderId last = 0;

    for (int i = 0; i < 1000; ++i) {
      std::vector<Trade> a, b;
      const int what = pick(1, 10);
      const Tick price = pick(95, 105);
      const Qty qty = pick(1, 50);
      if (what <= 7) {
        const Seat who = Seat(pick(1, 4));
        const Side side = pick(0, 1) ? Side::Buy : Side::Sell;
        const Kind kind = pick(1, 6) == 1 ? Kind::Market : Kind::Limit;
        last = fast.add(who, side, kind, price, qty, a);
        ASSERT_EQ(last, slow.add(who, side, kind, price, qty, b));
      } else {
        const OrderId id = OrderId(pick(1, int(last) + 1));
        const bool change = what == 8;
        const bool x = change ? fast.change(id, price, qty, a) : fast.cancel(id);
        const bool y = change ? slow.change(id, price, qty, b) : slow.cancel(id);
        ASSERT_EQ(x, y);
      }
      ASSERT_EQ(a, b) << "seed " << seed << ", order " << i;
      if (fast.best_bid() && fast.best_ask()) {
        ASSERT_LT(*fast.best_bid(), *fast.best_ask());
      }
    }
    ASSERT_EQ(fast.waiting(Side::Buy), slow.waiting(Side::Buy)) << "seed " << seed;
    ASSERT_EQ(fast.waiting(Side::Sell), slow.waiting(Side::Sell)) << "seed " << seed;
  }
}
