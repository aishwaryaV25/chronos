#pragma once
#include <cstdint>

// Same numbers on every machine. std::uniform_int_distribution does not promise that.
struct Rng {
  std::uint64_t state;

  std::uint64_t next() {                          // SplitMix64
    std::uint64_t z = (state += 0x9E3779B97F4A7C15ull);
    z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ull;
    z = (z ^ (z >> 27)) * 0x94D049BB133111EBull;
    return z ^ (z >> 31);
  }

  // A whole number from lo to hi, both included.
  std::int64_t range(std::int64_t lo, std::int64_t hi) {
    const std::uint64_t n = std::uint64_t(hi - lo) + 1;
    const std::uint64_t limit = UINT64_MAX - UINT64_MAX % n;
    std::uint64_t x;
    do { x = next(); } while (x >= limit);
    return lo + std::int64_t(x % n);
  }

  bool chance(int out_of_1000) { return range(1, 1000) <= out_of_1000; }
};
