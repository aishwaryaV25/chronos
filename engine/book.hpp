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

  bool cancel(OrderId id) {
    auto found = index_.find(id);
    if (found == index_.end()) return false;
    remove(found);
    return true;
  }

  bool change(OrderId id, Tick price, Qty qty, std::vector<Trade>& out) {
    auto found = index_.find(id);
    if (found == index_.end() || qty <= 0) return false;
    Order& now = *found->second.it;
    if (price == now.price && qty <= now.left) {   // smaller: keep the place in line
      now.left = qty;
      return true;
    }
    Order moved = now;                             // anything else: go to the back
    remove(found);
    moved.price = price;
    moved.left = qty;
    place(moved, Kind::Limit, out);
    return true;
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
  void match(Order& in, Kind kind, Levels& levels, std::vector<Trade>& out) {
    while (in.left > 0 && !levels.empty()) {
      auto level = levels.begin();                // best price on the other side
      const Tick price = level->first;
      const bool ok = kind == Kind::Market ||
          (in.side == Side::Buy ? price <= in.price : price >= in.price);
      if (!ok) return;
      Order& oldest = level->second.front();
      if (oldest.owner == in.owner) { in.left = 0; return; }   // no self-trading
      const Qty q = std::min(in.left, oldest.left);
      out.push_back({in.id, oldest.id, in.owner, oldest.owner, in.side, price, q});
      in.left -= q;
      oldest.left -= q;
      if (oldest.left == 0) {
        index_.erase(oldest.id);
        level->second.pop_front();
        if (level->second.empty()) levels.erase(level);
      }
    }
  }

  void remove(Index::iterator found) {
    const Spot spot = found->second;
    const Tick price = spot.it->price;
    index_.erase(found);
    if (spot.side == Side::Buy) take_out(bids_, price, spot.it);
    else                        take_out(asks_, price, spot.it);
  }
  template <class Levels>
  static void take_out(Levels& levels, Tick price, Queue::iterator it) {
    auto level = levels.find(price);
    level->second.erase(it);
    if (level->second.empty()) levels.erase(level);
  }

  std::map<Tick, Queue, std::greater<>> bids_;    // highest price first
  std::map<Tick, Queue> asks_;                    // lowest price first
  Index index_;
  OrderId next_id_ = 1;
};
