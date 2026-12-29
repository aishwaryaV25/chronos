#pragma once
#include "market.hpp"

// A market is a list of things that happen. Take some away and it is still a market.
struct Event {
  enum Kind { Price = 0, Buys = 1, Sells = 2 };
  int step = 0;
  int kind = Price;
  int value = 0;                                  // Price: move in 1/256 ticks. Others: shares.
};

inline std::vector<Event> events_of(const Market& m) {
  std::vector<Event> list;
  for (int t = 0; t < kSteps; ++t) {
    if (const CrowdOrder& c = m.crowd[t]; c.qty > 0)
      list.push_back({t, c.side == Side::Buy ? Event::Buys : Event::Sells, int(c.qty)});
    if (const std::int64_t move = m.fair[t + 1] - m.fair[t])
      list.push_back({t, Event::Price, int(move)});
  }
  return list;
}

// The market where only these things happen.
inline Market market_from(const std::vector<Event>& list) {
  Market m;
  m.crowd.resize(kSteps);
  std::vector<std::int64_t> move(kSteps, 0);
  for (const Event& e : list) {
    if (e.step < 0 || e.step >= kSteps) continue;
    if (e.kind == Event::Price) move[e.step] = e.value;
    else m.crowd[e.step] = {e.value, e.kind == Event::Buys ? Side::Buy : Side::Sell};
  }
  m.fair.push_back(10000 * kOne);
  for (std::int64_t d : move) m.fair.push_back(m.fair.back() + d);
  return m;
}
