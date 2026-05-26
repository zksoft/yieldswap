// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract YieldSwap {
  struct Order { address maker; uint256 amount; uint256 ask; bool active; uint256 createdAt; }
  Order[] public orders;
  mapping(address => uint256[]) private _myOrders;
  event OrderCreated(uint256 indexed id, address maker, uint256 amount, uint256 ask);
  event OrderFilled(uint256 indexed id, address taker);
  event OrderCancelled(uint256 indexed id);
  function createOrder(uint256 ask) external payable returns (uint256) {
    require(msg.value > 0, "no ETH");
    uint256 id = orders.length;
    orders.push(Order(msg.sender, msg.value, ask, true, block.timestamp));
    _myOrders[msg.sender].push(id); emit OrderCreated(id, msg.sender, msg.value, ask); return id;
  }
  function fillOrder(uint256 id) external payable {
    Order storage o = orders[id];
    require(o.active && msg.value >= o.ask, "invalid");
    o.active = false;
    payable(o.maker).transfer(msg.value);
    payable(msg.sender).transfer(o.amount);
    emit OrderFilled(id, msg.sender);
  }
  function cancelOrder(uint256 id) external {
    Order storage o = orders[id];
    require(o.active && o.maker == msg.sender, "denied");
    o.active = false; payable(msg.sender).transfer(o.amount); emit OrderCancelled(id);
  }
  function getMyOrders() external view returns (uint256[] memory) { return _myOrders[msg.sender]; }
  function totalOrders() external view returns (uint256) { return orders.length; }
}