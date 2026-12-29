#pragma once
#include "match.hpp"

// Where every point came from. All amounts are in 1/256 ticks times shares.
struct Autopsy {
  std::vector<std::int64_t> edge;                 // by who you traded with
  std::int64_t holding = 0;                       // price moves while holding
  std::int64_t total = 0;
  int worst_step = 0;                             // the single most expensive step
  std::int64_t worst_cost = 0;
  Qty worst_position = 0;
};

inline Autopsy explain(const Match& m, int seat) {
  Autopsy a;
  a.edge.resize(m.players().size() + 1);
  const auto& fair = m.market().fair;
  const auto& fills = m.fills(seat);
  Qty position = 0;
  std::size_t i = 0;
  for (int t = 0; t < m.step(); ++t) {
    for (; i < fills.size() && fills[i].step == t; ++i) {
      const Fill& f = fills[i];                   // was the price good or bad?
      a.edge[f.with] += f.dir * f.qty * (fair[t] - f.price * kOne);
      position += f.dir * f.qty;
    }
    const std::int64_t moved = position * (fair[t + 1] - fair[t]);
    a.holding += moved;
    if (moved < a.worst_cost) {
      a.worst_step = t + 1; a.worst_cost = moved; a.worst_position = position;
    }
  }
  a.total = a.holding;
  for (std::int64_t e : a.edge) a.total += e;
  return a;
}
