# cloudhub-topup

TypeScript/JavaScript SDK client for the **CloudHub TopUp public REST API** — browse groups, items, products and regions, read your account balance, and verify, list, inspect and create top-up orders.

All requests are authenticated with an API key sent as the `x-api-key` header, and every method resolves to a plain `{ success, message, data }` result (it never throws on HTTP errors — failures come back with `success: false`).

> API base path: `{HOST}/topup/v1/public/...`
> Example host (staging): `https://api-staging.cloudhub.mn`

## Installation

```bash
npm install cloudhub-topup
# or
yarn add cloudhub-topup
```

## Quick start

### TypeScript

```ts
import { CloudTopup } from "cloudhub-topup";

const cloud = new CloudTopup({
  HOST: "<YOUR_API_HOST>",   // e.g. https://api-staging.cloudhub.mn
  API_KEY: "<YOUR_API_KEY>",
  LOGGER: false              // optional, default false
});

async function main() {
  const groups = await cloud.group.list();
  if (groups.success) {
    console.log(groups.data);
  } else {
    console.error(groups.message);
  }
}

main();
```

### JavaScript (CommonJS)

```js
const { CloudTopup } = require("cloudhub-topup");

const cloud = new CloudTopup({
  HOST: "<YOUR_API_HOST>",
  API_KEY: "<YOUR_API_KEY>",
  LOGGER: false
});

async function main() {
  const groups = await cloud.group.list();
  console.log(groups);
}

main();
```

## Configuration

`new CloudTopup(config)` accepts:

| Field     | Type      | Required | Description                                   |
| --------- | --------- | -------- | --------------------------------------------- |
| `HOST`    | `string`  | yes      | API host, without a trailing slash.           |
| `API_KEY` | `string`  | yes      | Sent as the `x-api-key` header on every call. |
| `LOGGER`  | `boolean` | no       | When `true`, logs each request/response. Default `false`. |

## Result shape

Every method returns a promise resolving to:

```ts
{
  success: boolean;
  message: string;
  data?: /* method-specific, see below */;
}
```

On failure, `success` is `false`, `message` carries the error, and `data` is the method's empty value (`[]`, `null`, or absent).

## API

The instance exposes six namespaces: `group`, `item`, `product`, `region`, `account`, `order`.

### group

```ts
cloud.group.list();            // data?: GroupT[]
cloud.group.info(group_id);    // group_id: string -> data?: GroupT
```

### item

```ts
cloud.item.list();             // data?: ItemT[]
cloud.item.info(item_id);      // item_id: string -> data?: ItemT
cloud.item.products(item_id);  // item_id: string -> data?: ItemT[]
```

### product

```ts
cloud.product.list();                  // data?: ProductT[]
cloud.product.info(product_id);        // product_id: string | number -> data?: ProductT
cloud.product.info_add_items(product_id); // product_id: string | number -> data: ProductAddItemT | null
```

### region

```ts
cloud.region.list();            // data?: RegionT[]
cloud.region.info(region_id);   // region_id: string -> data?: RegionT
```

### account

```ts
cloud.account.info();           // data: AccountT | null
```

### order

```ts
// Verify charge details before creating an order
cloud.order.verify(order_id, params);  // order_id: string, params: OrderVerifyT

// List orders (optionally filtered / paginated)
cloud.order.list(params?);             // params?: OrderListFilterT
// -> data: { orders: OrderT[]; total: number; page: number; limit: number } | null

// Fetch a single order by its UUID
cloud.order.details(order_uuid);       // order_uuid: string -> data?: OrderT

// Create a new top-up order
cloud.order.create({
  item_id: string;
  buy_num: number;
  callback: string;              // your callback URL
  order_id: string;              // your own reference id
  info?: Record<string, any>;    // optional charge fields
});                              // -> data?: OrderT
```

## Example: create an order

```ts
const created = await cloud.order.create({
  item_id: "<ITEM_ID>",
  buy_num: 1,
  callback: "<YOUR_CALLBACK_URL>",
  order_id: `REF-${Date.now()}`,
  info: {}
});

if (created.success) {
  console.log("order:", created.data);
}
```

## Example: list orders with a filter

```ts
const orders = await cloud.order.list({ page: "1", limit: "20", status: "success" });
if (orders.success && orders.data) {
  console.log(orders.data.orders, orders.data.total);
}
```

## Exported types

The following types are exported from the package for use in your own code:
`GroupT`, `ItemT`, `ProductT`, `ProductAddItemT`, `RegionT`, `AccountT`, `OrderT`, `CardT`, `ChargeTemplateT`, `OrderVerifyT`, `OrderVerifyResT`, `OrderListFilterT`.

Also exported: the `CloudTopup` class (default and named), the `CloudTopupConfig` interface, and the helpers `parseErr`, `queryparam` and `logAxios`.

## License

ISC
