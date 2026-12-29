#include <iostream>
#include "exchange.hpp"

// Type: buy 100 10, sell 101 5, cancel 1, book, quit
int main(int argc, char** argv) try {
  FileDisk disk(argc > 1 ? argv[1] : "chronos.log");
  Exchange exchange(disk);
  std::cout << "Ready. " << exchange.confirmed() << " commands recovered.\n";

  std::string word;
  while (std::cin >> word && word != "quit") {
    if (word == "book") {
      for (Side side : {Side::Sell, Side::Buy})
        for (const Order& o : exchange.book().waiting(side))
          std::cout << (side == Side::Buy ? "buy  " : "sell ") << o.price << " x " << o.left
                    << "  (order " << o.id << ")\n";
      continue;
    }
    Command c;
    if (word == "cancel") { c.type = Command::Cancel; std::cin >> c.id; }
    else if (word == "buy" || word == "sell") {
      c.who = word == "buy" ? 1 : 2;
      c.side = word == "buy" ? Side::Buy : Side::Sell;
      std::cin >> c.price >> c.qty;
    } else { std::cout << "I do not know: " << word << "\n"; continue; }
    if (!std::cin || (c.type == Command::Add && c.qty <= 0)) {
      std::cin.clear(); std::cout << "That is not a valid order.\n"; continue;
    }
    exchange.submit(c);
    std::cout << "Confirmed number " << exchange.confirm() << ".\n";
  }
} catch (const std::exception& e) {
  std::cerr << e.what() << "\n";
  return 1;
}
