#include <cstdio>
#include <cstdlib>
#include "autopsy.hpp"
#include "bots.hpp"

int main(int argc, char** argv) {
  const std::uint64_t seed = argc > 1 ? std::strtoull(argv[1], nullptr, 10) : 1;
  Match m(seed, table(tunable(Settings{})));
  m.finish();
  for (std::size_t s = 1; s <= m.players().size(); ++s)
    std::printf("%-9s %8.1f\n", m.players()[s - 1].name.c_str(), m.points(int(s)));
  const Autopsy a = explain(m, 1);
  std::printf("\nHolding while the price moved: %.1f\n", double(a.holding) / (kOne * 100));
  std::printf("Fingerprint: %016llx\n", (unsigned long long)m.fingerprint());
}
