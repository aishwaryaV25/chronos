#pragma once
#include <algorithm>
#include "types.hpp"

// Slow on purpose. One plain list, in arrival order, searched every time.
class SlowBook {
 public:
  OrderId add(Seat who, Side side, Kind kind, Tick price, Qty qty,
              std::vector<Trade>& out) {
    Order in{next_id_++, who, side, price, qty};
    place(in, kind, out);
    return in.id;
  }

  bool cancel(OrderId id) {
    auto it = find(id);
    if (it == orders_.end()) return false;
    orders_.erase(it);
    return true;
  }

  bool change(OrderId id, Tick price, Qty qty, std::vector<Trade>& out) {
    auto it = find(id);
    if (it == orders_.end() || qty <= 0) return false;
    if (price == it->price && qty <= it->left) { it->left = qty; return true; }
    Order moved = *it;
    orders_.erase(it);
    moved.price = price;
    moved.left = qty;
    place(moved, Kind::Limit, out);
    return true;
  }

  // Every waiting order on one side, best first.
  std::vector<Order> waiting(Side side) const {
    std::vector<Order> v;
    for (const Order& o : orders_) if (o.side == side) v.push_back(o);
    std::stable_sort(v.begin(), v.end(), [&](const Order& a, const Order& b) {
      return side == Side::Buy ? a.price > b.price : a.price < b.price;
    });
    return v;
  }

 private:
  std::vector<Order>::iterator find(OrderId id) {
    return std::find_if(orders_.begin(), orders_.end(),
                        [&](const Order& o) { return o.id == id; });
  }

  void place(Order& in, Kind kind, std::vector<Trade>& out) {
    while (in.left > 0) {
      auto best = orders_.end();
      for (auto it = orders_.begin(); it != orders_.end(); ++it) {
        if (it->side == in.side) continue;
        const bool ok = kind == Kind::Market ||
            (in.side == Side::Buy ? it->price <= in.price : it->price >= in.price);
        const bool better = best == orders_.end() ||
            (in.side == Side::Buy ? it->price < best->price : it->price > best->price);
        if (ok && better) best = it;     // ties keep the earlier order
      }
      if (best == orders_.end()) break;
      if (best->owner == in.owner) { in.left = 0; break; }
      const Qty q = std::min(in.left, best->left);
      out.push_back({in.id, best->id, in.owner, best->owner, in.side, best->price, q});
      in.left -= q;
      best->left -= q;
      if (best->left == 0) orders_.erase(best);
    }
    if (in.left > 0 && kind == Kind::Limit) orders_.push_back(in);
  }

  std::vector<Order> orders_;
  OrderId next_id_ = 1;
};
