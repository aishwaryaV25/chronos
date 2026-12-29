#pragma once
#include <cstdint>
#include <vector>

using Tick = std::int64_t;     // price in whole ticks
using Qty  = std::int64_t;     // number of shares
using OrderId = std::uint64_t; // 1, 2, 3... given out by the engine
using Seat = std::uint8_t;     // who is trading: 0, 1, 2...

enum class Side { Buy, Sell };
enum class Kind { Limit, Market };

inline Side opposite(Side s) { return s == Side::Buy ? Side::Sell : Side::Buy; }

struct Order {
  OrderId id;
  Seat owner;
  Side side;
  Tick price;
  Qty left;
  bool operator==(const Order&) const = default;
};

struct Trade {
  OrderId taker, maker;          // the new order, and the one already waiting
  Seat taker_seat, maker_seat;
  Side taker_side;
  Tick price;
  Qty qty;
  bool operator==(const Trade&) const = default;
};
