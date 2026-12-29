#pragma once
#include <array>
#include "book.hpp"
#include "disk.hpp"
#include "fingerprint.hpp"

struct Command {
  enum Type : std::int64_t { Add, Cancel } type = Add;
  Seat who = 0;
  Side side = Side::Buy;
  Kind kind = Kind::Limit;
  Tick price = 0;
  Qty qty = 0;
  OrderId id = 0;                                 // only for Cancel
  bool operator==(const Command&) const = default;
};

// One log record is always 72 bytes: eight numbers and a checksum.
namespace record {
constexpr std::size_t kSize = 72;
using Numbers = std::array<std::int64_t, 9>;

inline std::int64_t checksum(const Numbers& n) {
  Fingerprint f;
  for (int i = 0; i < 8; ++i) f.add(std::uint64_t(n[i]));
  return std::int64_t(f.value());
}
inline std::string pack(std::int64_t number, const Command& c) {
  Numbers n{number, c.type, c.who, std::int64_t(c.side), std::int64_t(c.kind),
            c.price, c.qty, std::int64_t(c.id), 0};
  n[8] = checksum(n);
  std::string bytes;
  for (std::int64_t x : n)
    for (int i = 0; i < 8; ++i) bytes.push_back(char(std::uint64_t(x) >> (8 * i)));
  return bytes;
}
// Reads the record that should have this number. False if it is damaged.
inline bool unpack(const std::string& log, std::size_t index, Command& c) {
  Numbers n{};
  for (std::size_t i = 0; i < kSize; ++i) {
    const auto byte = std::uint64_t(std::uint8_t(log[index * kSize + i]));
    n[i / 8] = std::int64_t(std::uint64_t(n[i / 8]) | byte << (8 * (i % 8)));
  }
  if (n[0] != std::int64_t(index) || n[8] != checksum(n)) return false;
  c = {Command::Type(n[1]), Seat(n[2]), Side(n[3]), Kind(n[4]), n[5], n[6], OrderId(n[7])};
  return true;
}
}

class Exchange {
 public:
  // Starting up: read the log and replay it.
  explicit Exchange(Disk& disk) : disk_(disk) {
    const std::string log = disk_.read_all();
    const std::size_t whole = log.size() / record::kSize;
    std::size_t good = 0;
    Command c;
    while (good < whole && record::unpack(log, good, c)) { apply(c); ++good; }

    // A damaged last record was cut off by a crash. Damage before that is serious.
    for (std::size_t later = good + 1; later < whole; ++later)
      if (record::unpack(log, later, c))
        throw std::runtime_error("The log is damaged at record " + std::to_string(good));
    if (good * record::kSize != log.size()) disk_.cut(good * record::kSize);
    // Records found here may still be only in the system's memory. Save before confirming them.
    if (!disk_.sync()) throw std::runtime_error("The disk failed. Stop now.");
    written_ = confirmed_ = good;
  }

  // Not confirmed yet. Tell the client nothing.
  void submit(const Command& c) {
    disk_.append(record::pack(std::int64_t(written_), c));
    ++written_;
    apply(c);
  }

  // Now it is safe to answer. Returns how many commands are confirmed.
  std::size_t confirm() {
    if (!disk_.sync()) throw std::runtime_error("The disk failed. Stop now.");
    return confirmed_ = written_;
  }

  std::size_t confirmed() const { return confirmed_; }
  std::size_t written() const { return written_; }
  std::uint64_t fingerprint() const { return print_.value(); }
  const Book& book() const { return book_; }

 private:
  void apply(const Command& c) {
    std::vector<Trade> trades;
    if (c.type == Command::Add) print_.add(book_.add(c.who, c.side, c.kind, c.price, c.qty, trades));
    else print_.add(std::uint64_t(book_.cancel(c.id)));
    for (const Trade& t : trades) print_.add(t);
  }

  Disk& disk_;
  Book book_;
  Fingerprint print_;
  std::size_t written_ = 0, confirmed_ = 0;
};
