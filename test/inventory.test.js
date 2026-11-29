'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function makeProduct(stock, reserved) {
  return {
    id: 17,
    sku: 'SKU-17',
    name: 'Rice',
    category: 'Staples & Grains',
    unit: 'bag',
    hsn: '1006',
    price: 10,
    stock: stock,
    reserved: reserved,
    reorderLevel: 5
  };
}

test('CURRENT BEHAVIOUR: check accepts qty 1 when sellable stock is 1', function () {
  const product = makeProduct(1, 0);

  assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 1 }]), {
    ok: true
  });
});

test('CURRENT BEHAVIOUR: check rejects qty 2 when sellable stock is 1', function () {
  const product = makeProduct(1, 0);

  assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 2 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: check accepts qty 0 when sellable stock is 1', function () {
  const product = makeProduct(1, 0);

  assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 0 }]), {
    ok: true
  });
});

test('CURRENT BEHAVIOUR: stock 4 reserved 3 leaves one sellable unit that check accepts', function () {
  const product = makeProduct(4, 3);

  assert.equal(inventory.getSellableStock(product), 1);
  assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 1 }]), {
    ok: true
  });
});

test('CURRENT BEHAVIOUR: reserve then cancel of a pending order restores stock once', function () {
  const product = makeProduct(4, 1);
  // Match routes/orders.js items.push(): id, sku, name, hsn, price, qty.
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 1
  }];
  const db = {
    products: [product],
    orders: [{
      id: 901,
      status: 'pending',
      paymentMode: 'cash',
      customerId: null,
      items: items,
      total: 10
    }]
  };

  const beforeOrder = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };

  const result = orders.cancel(db, 901, 'characterization');
  const afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual([beforeOrder, afterReserve, afterCancel], [
    { stock: 4, reserved: 1 },
    { stock: 3, reserved: 1 },
    { stock: 4, reserved: 1 }
  ]);
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
});

test('CORRECT BEHAVIOUR: check allows exactly the remaining sellable quantity', function () {
  const product = makeProduct(4, 3);

  assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 1 }]), {
    ok: true
  });
});

test('CORRECT BEHAVIOUR: check aggregates duplicate product lines before allowing stock', function () {
  const product = makeProduct(4, 2);
  const exactItems = [
    { id: product.id, qty: 1 },
    { id: product.id, qty: 1 }
  ];
  const excessItems = [
    { id: product.id, qty: 1 },
    { id: product.id, qty: 2 }
  ];

  assert.deepEqual(inventory.check([product], exactItems), { ok: true });
  assert.deepEqual(inventory.check([product], excessItems), {
    ok: false,
    msg: 'Rice is out of stock (2 sellable available)'
  });
});

test('CORRECT BEHAVIOUR: cancelling a pending order restores stock exactly once', function () {
  const product = makeProduct(4, 1);
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 1
  }];
  const db = {
    products: [product],
    orders: [{
      id: 902,
      status: 'pending',
      paymentMode: 'cash',
      customerId: null,
      items: items,
      total: 10
    }]
  };
  const beforeOrder = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };
  const firstCancel = orders.cancel(db, 902, 'characterization');
  const afterFirstCancel = { stock: product.stock, reserved: product.reserved };
  const secondCancel = orders.cancel(db, 902, 'characterization');
  const afterSecondCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual([beforeOrder, afterReserve, afterFirstCancel, afterSecondCancel], [
    { stock: 4, reserved: 1 },
    { stock: 3, reserved: 1 },
    { stock: 4, reserved: 1 },
    { stock: 4, reserved: 1 }
  ]);
  assert.equal(firstCancel.ok, true);
  assert.equal(secondCancel.ok, false);
});
