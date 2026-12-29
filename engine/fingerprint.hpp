#pragma once
#include "types.hpp"

// Turns a long list of trades into one number. Any difference changes it.
class Fingerprint {
 public:
  void add(std::uint64_t value) {                 // FNV-1a, one byte at a time
    for (int i = 0; i < 8; ++i) {
      hash_ ^= (value >> (8 * i)) & 0xff;
      hash_ *= 0x100000001b3ull;
    }
  }
  void add(const Trade& t) {
    add(t.taker); add(t.maker);
    add(std::uint64_t(t.taker_side == Side::Buy ? 1 : 0));
    add(std::uint64_t(t.price)); add(std::uint64_t(t.qty));
  }
  std::uint64_t value() const { return hash_; }

 private:
  std::uint64_t hash_ = 0xcbf29ce484222325ull;
};
