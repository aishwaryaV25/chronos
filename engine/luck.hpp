#pragma once
#include <cmath>

// Chance of at least `wins` heads in `n` coin flips. Small means it is not just luck.
inline double luck(int wins, int n) {
  double ways = 1.0, enough = 0.0;                // ways = how many ways to get k heads
  for (int k = 0; k <= n; ++k) {
    if (k >= wins) enough += ways;
    ways = ways * (n - k) / (k + 1);
  }
  return enough / std::pow(2.0, n);
}

// Testing many changes gives luck many chances, so the bar gets higher.
inline bool holds_up(int wins, int n, int changes_tested) {
  return luck(wins, n) < 0.05 / changes_tested;
}
