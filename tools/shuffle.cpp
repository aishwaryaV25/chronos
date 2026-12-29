#include <cstdio>
#include <random>
#include "book.hpp"
#include "fingerprint.hpp"

// Sends 100,000 random orders and prints one number that sums up every trade.
int main() {
  std::mt19937_64 random(1);
  Book book;
  Fingerprint print;
  std::vector<Trade> trades;
  for (int i = 0; i < 100000; ++i) {
    const Seat who = Seat(1 + random() % 4);
    const Side side = random() % 2 ? Side::Buy : Side::Sell;
    const Tick price = 95 + Tick(random() % 11);
    const Qty qty = 1 + Qty(random() % 50);
    trades.clear();
    book.add(who, side, Kind::Limit, price, qty, trades);
    for (const Trade& t : trades) print.add(t);
  }
  std::printf("%016llx\n", (unsigned long long)print.value());
}
