#pragma once
#include <algorithm>
#include <functional>
#include <list>
#include <map>
#include <optional>
#include <unordered_map>
#include "types.hpp"

class Book {
 public:
  OrderId add(Seat who, Side side, Kind kind, Tick price, Qty qty,
              std::vector<Trade>& out) {
    Order in{next_id_++, who, side, price, qty};
    place(in, kind, out);
    return in.id;
  }

  std::optional<Tick> best_bid() const {
    if (bids_.empty()) return std::nullopt;
    return bids_.begin()->first;
  }
  std::optional<Tick> best_ask() const {
    if (asks_.empty()) return std::nullopt;
    return asks_.begin()->first;
  }

  // Every waiting order on one side, best first.
  std::vector<Order> waiting(Side side) const {
    std::vector<Order> v;
    if (side == Side::Buy)
      for (auto& [price, queue] : bids_) v.insert(v.end(), queue.begin(), queue.end());
    else
      for (auto& [price, queue] : asks_) v.insert(v.end(), queue.begin(), queue.end());
    return v;
  }

  // The order with this id, or nothing if it is no longer waiting.
  const Order* find(OrderId id) const {
    auto found = index_.find(id);
    return found == index_.end() ? nullptr : &*found->second.it;
  }

 private:
  using Queue = std::list<Order>;                 // oldest order at the front
  struct Spot { Side side; Queue::iterator it; };
  using Index = std::unordered_map<OrderId, Spot>;

  void place(Order& in, Kind kind, std::vector<Trade>& out) {
    if (in.side == Side::Buy) match(in, kind, asks_, out);
    else                      match(in, kind, bids_, out);
    if (in.left == 0 || kind == Kind::Market) return;
    Queue& queue = in.side == Side::Buy ? bids_[in.price] : asks_[in.price];
    queue.push_back(in);
    index_[in.id] = {in.side, std::prev(queue.end())};
  }

  template <class Levels>
  void match(Order&, Kind, Levels&, std::vector<Trade>&) {}   // step 10 fills this in

  std::map<Tick, Queue, std::greater<>> bids_;    // highest price first
  std::map<Tick, Queue> asks_;                    // lowest price first
  Index index_;
  OrderId next_id_ = 1;
};
