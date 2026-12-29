#include <cstdio>
#include <emscripten/bind.h>
#include "autopsy.hpp"
#include "bots.hpp"
#include "events.hpp"
#include "luck.hpp"
#include "exchange.hpp"
#include "fake_disk.hpp"
using emscripten::val;

constexpr double kPoints = kOne * 100;            // turns engine money into points

class WebMatch {
 public:
  WebMatch(int seed, Settings s)
      : market_(make_market(seed)), brain_(tunable(s)), match_(market_, table(brain_)) {}

  // These three change the match, so call them before it starts.
  // A bot that is moved from JavaScript, step by step:
  void take_over() { brain_ = nullptr; match_ = Match(market_, table(brain_)); }
  // A market made of these events only: step, kind, value, step, kind, value...
  void use_events(val list) {
    const std::vector<int> n = emscripten::convertJSArrayToNumberVector<int>(list);
    std::vector<Event> events;
    for (std::size_t i = 0; i + 2 < n.size(); i += 3) events.push_back({n[i], n[i + 1], n[i + 2]});
    market_ = market_from(events);
    match_ = Match(market_, table(brain_));
  }
  // One seat has no orders for a while. Call this last.
  void sit_out(int seat, int from, int to) { match_.sit_out(seat, from, to); }

  bool done() const { return match_.done(); }
  // Call this before playing to remember the order book at every step.
  void keep_tape() { taping_ = true; }
  void advance() { match_.advance(); if (taping_) note(); }
  void finish() { while (!match_.done()) advance(); }

  val view() const {
    const View v = match_.view(1);
    val o = val::object();
    o.set("step", v.step);
    o.set("fair", double(v.fair) / kOne);
    o.set("position", int(v.position));
    o.set("flow", double(v.flow) / kOne);
    o.set("bestBid", v.best_bid ? val(double(*v.best_bid)) : val::null());
    o.set("bestAsk", v.best_ask ? val(double(*v.best_ask)) : val::null());
    return o;
  }

  void reply(bool has_bid, double bid, bool has_ask, double ask, int size, int keep) {
    Reply r;
    if (has_bid) r.bid = Tick(bid);
    if (has_ask) r.ask = Tick(ask);
    r.size = size;
    r.keep_within = keep;
    match_.reply(1, r);
  }

  double points() const { return match_.points(1); }

  val result() const {
    const Autopsy a = explain(match_, 1);
    val names = val::array(), points = val::array(), curves = val::array(), edges = val::array();
    int place = 1;
    for (int seat = 1; seat <= int(match_.players().size()); ++seat) {
      names.call<void>("push", match_.players()[seat - 1].name);
      points.call<void>("push", match_.points(seat));
      if (match_.points(seat) > match_.points(1)) ++place;
      val curve = val::array();
      for (std::int64_t money : match_.curve(seat)) curve.call<void>("push", money / kPoints);
      curves.call<void>("push", curve);
    }
    for (std::int64_t e : a.edge) edges.call<void>("push", e / kPoints);

    const auto& fair = match_.market().fair;
    val worst = val::object();
    worst.set("step", a.worst_step);
    worst.set("cost", a.worst_cost / kPoints);
    worst.set("position", int(a.worst_position));
    worst.set("move", a.worst_step ? double(fair[a.worst_step] - fair[a.worst_step - 1]) / kOne : 0.0);

    char print[17];
    std::snprintf(print, sizeof print, "%016llx", (unsigned long long)match_.fingerprint());
    val o = val::object();
    o.set("names", names);
    o.set("points", points);
    o.set("place", place);
    o.set("curves", curves);
    o.set("edges", edges);                        // 0 is the crowd, then one per seat
    o.set("holding", a.holding / kPoints);
    o.set("total", a.total / kPoints);
    o.set("worst", worst);
    o.set("fingerprint", std::string(print));
    if (taping_) o.set("tape", tape());
    return o;
  }

 private:
  // Every waiting order after this step: side (0 buy, 1 sell), price, seat, shares.
  // Orders at one price are in queue order, so the page can show who is first.
  void note() {
    starts_.push_back(int(orders_.size()));
    for (Side side : {Side::Buy, Side::Sell})
      for (const Order& o : match_.book().waiting(side))
        orders_.insert(orders_.end(), {side == Side::Buy ? 0 : 1, int(o.price), int(o.owner), int(o.left)});
  }
  val tape() const {
    std::vector<double> fair;
    for (std::int64_t f : match_.market().fair) fair.push_back(double(f) / kOne);
    std::vector<int> fills;                       // step, +1 bought or -1 sold, shares, price, with
    for (const Fill& f : match_.fills(1))
      fills.insert(fills.end(), {f.step, f.dir, int(f.qty), int(f.price), int(f.with)});
    val o = val::object();                        // slice() copies out of C++ memory
    o.set("fair", val(emscripten::typed_memory_view(fair.size(), fair.data())).call<val>("slice"));
    o.set("fills", val(emscripten::typed_memory_view(fills.size(), fills.data())).call<val>("slice"));
    o.set("orders", val(emscripten::typed_memory_view(orders_.size(), orders_.data())).call<val>("slice"));
    o.set("starts", val(emscripten::typed_memory_view(starts_.size(), starts_.data())).call<val>("slice"));
    return o;
  }
  Market market_;
  Brain brain_;
  Match match_;
  bool taping_ = false;
  std::vector<int> orders_, starts_;
};

// Everything that happens in a market, as one flat list.
val market_events(int seed) {
  std::vector<int> flat;
  for (const Event& e : events_of(make_market(seed))) flat.insert(flat.end(), {e.step, e.kind, e.value});
  return val(emscripten::typed_memory_view(flat.size(), flat.data())).call<val>("slice");
}

// The real exchange on the pretend disk, for the "crash it yourself" page.
class CrashDemo {
 public:
  void send(bool buy, int price, int qty) {
    exchange_->submit({Command::Add, Seat(buy ? 1 : 2), buy ? Side::Buy : Side::Sell,
                       Kind::Limit, price, qty});
  }
  void save() { exchange_->confirm(); }
  void lose_power() { exchange_.reset(); disk_.lose_power(rng_); }
  void restart() { exchange_.emplace(disk_); }
  bool running() const { return exchange_.has_value(); }
  int saved() const { return running() ? int(exchange_->confirmed()) : 0; }
  int sent() const { return running() ? int(exchange_->written()) : 0; }
  int waiting(bool buy) const {
    return running() ? int(exchange_->book().waiting(buy ? Side::Buy : Side::Sell).size()) : 0;
  }

 private:
  FakeDisk disk_;
  Rng rng_{1};
  std::optional<Exchange> exchange_{disk_};
};

EMSCRIPTEN_BINDINGS(chronos) {
  emscripten::value_object<Settings>("Settings")
      .field("distance", &Settings::distance)
      .field("push", &Settings::push)
      .field("follow", &Settings::follow)
      .field("size", &Settings::size)
      .field("hold_place", &Settings::hold_place);
  emscripten::class_<WebMatch>("Match")
      .constructor<int, Settings>()
      .function("take_over", &WebMatch::take_over)
      .function("use_events", &WebMatch::use_events)
      .function("sit_out", &WebMatch::sit_out)
      .function("keep_tape", &WebMatch::keep_tape)
      .function("done", &WebMatch::done)
      .function("advance", &WebMatch::advance)
      .function("finish", &WebMatch::finish)
      .function("view", &WebMatch::view)
      .function("reply", &WebMatch::reply)
      .function("points", &WebMatch::points)
      .function("result", &WebMatch::result);
  emscripten::function("holds_up", &holds_up);
  emscripten::function("market_events", &market_events);
  emscripten::class_<CrashDemo>("CrashDemo")
      .constructor<>()
      .function("send", &CrashDemo::send)
      .function("save", &CrashDemo::save)
      .function("lose_power", &CrashDemo::lose_power)
      .function("restart", &CrashDemo::restart)
      .function("running", &CrashDemo::running)
      .function("saved", &CrashDemo::saved)
      .function("sent", &CrashDemo::sent)
      .function("waiting", &CrashDemo::waiting);
}
