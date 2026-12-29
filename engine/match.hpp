#pragma once
#include <functional>
#include <string>
#include "book.hpp"
#include "fingerprint.hpp"
#include "market.hpp"

// What a bot can see.
struct View {
  std::int64_t fair = 0;                          // in 1/256 ticks
  Qty position = 0;                               // below zero means it owes shares
  std::int64_t flow = 0;                          // recent buying (+) or selling (-)
  std::optional<Tick> best_bid, best_ask;
  int step = 0;
};

// What a bot can answer: offer two prices, or trade right now, or nothing.
struct Reply {
  std::optional<Tick> bid, ask;
  Qty size = 30;
  int keep_within = -1;                           // -1: always replace the old order
  std::optional<Side> take;                       // trade now, on this side
  Tick take_price = 0;
};

using Brain = std::function<Reply(const View&)>;
struct Player { std::string name; int delay; Brain brain; };   // no brain: moved by hand

struct Fill { int step; int dir; Qty qty; Tick price; Seat with; };  // dir +1 bought, -1 sold

class Match {
 public:
  static constexpr Qty kStop = 300;               // stop adding beyond this position

  Match(std::uint64_t seed, std::vector<Player> players)
      : Match(make_market(seed), std::move(players)) {}
  Match(Market market, std::vector<Player> players)
      : market_(std::move(market)), players_(std::move(players)),
        states_(players_.size() + 1), mail_(kSteps + 8) {}

  bool done() const { return step_ == kSteps; }
  int step() const { return step_; }
  const Market& market() const { return market_; }
  const Book& book() const { return book_; }
  const std::vector<Player>& players() const { return players_; }
  const std::vector<Fill>& fills(int seat) const { return states_[seat].fills; }
  const std::vector<std::int64_t>& curve(int seat) const { return states_[seat].curve; }
  std::uint64_t fingerprint() const { return print_.value(); }
  double points(int seat) const { return double(states_[seat].curve.back()) / (kOne * 100); }

  // Play one step. Seat 0 is the crowd, so the first player sits in seat 1.
  void advance() {
    deliver();
    if (const CrowdOrder& c = market_.crowd[step_]; c.qty > 0) {
      trade(0, c.side, Kind::Market, 0, c.qty);
      const int dir = c.side == Side::Buy ? 1 : -1;
      flow_ = flow_ * 9 / 10 + dir * c.qty * kOne / 250;
    }
    ++step_;                                      // the fair price moves
    for (std::size_t s = 1; s < states_.size(); ++s) {
      State& me = states_[s];
      me.curve.push_back(me.cash + me.position * market_.fair[step_]);
      if (players_[s - 1].brain) reply(int(s), players_[s - 1].brain(view(int(s))));
    }
  }
  void finish() { while (!done()) advance(); }

  View view(int seat) const {
    return {market_.fair[step_], states_[seat].position, flow_,
            book_.best_bid(), book_.best_ask(), step_};
  }
  // This seat has no orders for the answers it gives from step `from` until `to`.
  void sit_out(int seat, int from, int to) { out_ = {seat, from, to}; }

  // The answer reaches the exchange after this player's delay.
  void reply(int seat, const Reply& r) {
    const int delay = players_[seat - 1].delay;
    const bool out = seat == out_.seat && step_ >= out_.from && step_ < out_.to;
    mail_[step_ + delay - 1].push_back({seat, delay, out ? Reply{} : r});
  }

 private:
  struct State {
    Qty position = 0;
    std::int64_t cash = 0;                        // in 1/256 ticks
    OrderId bid = 0, ask = 0;
    std::vector<Fill> fills;
    std::vector<std::int64_t> curve{0};
  };
  struct Message { int seat; int delay; Reply reply; };
  struct Out { int seat = 0; int from = 0; int to = 0; };

  void deliver() {
    auto& box = mail_[step_];
    const int n = int(players_.size());
    std::sort(box.begin(), box.end(), [&](const Message& a, const Message& b) {
      if (a.delay != b.delay) return a.delay < b.delay;         // faster bots first
      return (a.seat + step_) % n < (b.seat + step_) % n;       // then take turns
    });
    for (const Message& m : box) {
      State& me = states_[m.seat];
      if (m.reply.take) {
        const OrderId id = trade(Seat(m.seat), *m.reply.take, Kind::Limit,
                                 m.reply.take_price, m.reply.size);
        book_.cancel(id);                         // do not leave the rest waiting
        continue;
      }
      quote(m.seat, Side::Buy, m.reply.bid, m.reply, me.bid);
      quote(m.seat, Side::Sell, m.reply.ask, m.reply, me.ask);
    }
  }

  void quote(int seat, Side side, std::optional<Tick> price, const Reply& r, OrderId& id) {
    const int dir = side == Side::Buy ? 1 : -1;
    const bool stop = !price || states_[seat].position * dir >= kStop;
    if (const Order* old = book_.find(id)) {
      if (!stop && std::abs(old->price - *price) <= r.keep_within) return;
      book_.cancel(id);
    }
    if (stop) return;
    Tick p = *price;                              // never cross the other side
    if (side == Side::Buy) { if (auto a = book_.best_ask()) p = std::min(p, *a - 1); }
    else                   { if (auto b = book_.best_bid()) p = std::max(p, *b + 1); }
    id = trade(Seat(seat), side, Kind::Limit, p, r.size);
  }

  OrderId trade(Seat who, Side side, Kind kind, Tick price, Qty qty) {
    trades_.clear();
    const OrderId id = book_.add(who, side, kind, price, qty, trades_);
    for (const Trade& t : trades_) {
      print_.add(t);
      const int dir = t.taker_side == Side::Buy ? 1 : -1;
      record(t.taker_seat, dir, t, t.maker_seat);
      record(t.maker_seat, -dir, t, t.taker_seat);
    }
    return id;
  }
  void record(Seat who, int dir, const Trade& t, Seat with) {
    State& s = states_[who];
    s.position += dir * t.qty;
    s.cash -= dir * t.qty * t.price * kOne;
    s.fills.push_back({step_, dir, t.qty, t.price, with});
  }

  Market market_;
  std::vector<Player> players_;
  std::vector<State> states_;                     // seat 0 is the crowd
  std::vector<std::vector<Message>> mail_;        // mail_[t] arrives at step t
  std::vector<Trade> trades_;
  Book book_;
  Fingerprint print_;
  std::int64_t flow_ = 0;
  int step_ = 0;
  Out out_;
};
