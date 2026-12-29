#pragma once
#include <algorithm>
#include <vector>
#include "rng.hpp"
#include "types.hpp"

constexpr int kSteps = 600;
constexpr std::int64_t kOne = 256;                // the fair price is in 1/256 ticks

struct CrowdOrder { Qty qty = 0; Side side = Side::Buy; };   // qty 0 means no order

struct Market {
  std::vector<std::int64_t> fair;                 // kSteps + 1 prices
  std::vector<CrowdOrder> crowd;                  // kSteps entries
};

// Everything here is decided before any bot trades.
inline Market make_market(std::uint64_t seed) {
  Rng rng{seed};
  Market m;
  m.fair.push_back(10000 * kOne);
  m.crowd.resize(kSteps);
  std::int64_t drift = 0;
  for (int t = 0; t < kSteps; ++t) {
    drift = drift * 97 / 100 + rng.range(-54, 54);
    std::int64_t move = drift * 22 / 100;
    for (int i = 0; i < 3; ++i) move += rng.range(-141, 141);
    if (rng.chance(14)) {                         // a sudden jump
      const std::int64_t size = rng.range(6, 14) * kOne;
      move += rng.chance(500) ? size : -size;
    }
    m.fair.push_back(m.fair.back() + move);

    if (rng.chance(620)) {                        // an ordinary trader arrives
      const int lean = int(std::clamp<std::int64_t>(drift * 450 / kOne, -420, 420));
      m.crowd[t].side = rng.chance(500 + lean) ? Side::Buy : Side::Sell;
      m.crowd[t].qty = 10 * rng.range(1, 4);
    }
  }
  return m;
}
