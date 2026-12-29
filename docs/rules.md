# Exchange rules

1. A buy order trades with the cheapest seller first. A sell order trades with the highest buyer.
2. At the same price, the order that arrived first trades first.
3. The trade happens at the price of the order that was already waiting.
4. What is left of a limit order waits in the book. What is left of a market order is dropped.
5. Making an order smaller keeps its place. Any other change sends it to the back.
6. Nobody trades with themselves. The rest of the new order is dropped.
7. Prices and shares are whole numbers. An order must be for at least one share.
