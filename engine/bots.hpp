#pragma once
#include "match.hpp"

// Round down or up to a whole tick, also for negative numbers.
inline Tick floor_tick(std::int64_t x) { return x >= 0 ? x / kOne : -((-x + kOne - 1) / kOne); }
inline Tick ceil_tick(std::int64_t x) { return -floor_tick(-x); }

// Offer to buy and sell at the same distance from a centre price.
inline Reply around(std::int64_t centre, std::int64_t distance, Qty size, int keep_within) {
  Reply r;
  r.bid = floor_tick(centre - distance);
  r.ask = ceil_tick(centre + distance);
  r.size = size;
  r.keep_within = keep_within;
  return r;
}

// 1. Steady: always 3 ticks from the fair price. Replaces its orders every step.
inline Reply steady(const View& v) { return around(v.fair, 3 * kOne, 30, -1); }
