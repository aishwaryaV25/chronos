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

// 2. Stoikov: moves its centre away from what it holds.
//    shift    = gamma * sigma^2 * tau                      = 0.36 ticks per 10 shares
//    distance = shift / 2 + ln(1 + gamma / kappa) / gamma  = 2.14 ticks
//    with gamma 0.02, sigma^2 0.45, tau 40, kappa 0.5, stored in 1/256 ticks.
inline Reply stoikov(const View& v) {
  constexpr std::int64_t shift_per_1000_shares = 9216, distance = 548;
  return around(v.fair - v.position * shift_per_1000_shares / 1000, distance, 30, 0);
}

// The settings a visitor can change. Pressure and Patient use them too.
struct Settings {
  int distance = 2;        // ticks from the fair price
  int push = 0;            // ticks of shift per 100 shares held
  int follow = 0;          // how strongly to follow recent buying and selling
  int size = 30;           // shares per order
  bool hold_place = false; // keep an order unless it is 2 ticks wrong
};

inline Brain tunable(Settings s, int keep_within = -1) {
  if (s.hold_place) keep_within = 1;
  return [=](const View& v) {
    const std::int64_t centre =
        v.fair - s.push * v.position * kOne / 100 + s.follow * v.flow;
    return around(centre, s.distance * kOne, s.size, keep_within);
  };
}

// 3. Pressure: follows recent buying and selling.
inline Brain pressure() { return tunable({3, 2, 2, 30, false}, 0); }

// 4. Patient: keeps its place in the queue.
inline Brain patient() { return tunable({3, 2, 0, 30, true}); }
