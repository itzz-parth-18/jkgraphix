import assert from "node:assert/strict";
import test from "node:test";
import { addressKey, parseAddress } from "./customer-addresses";

const address = {
  fullName: "Example Customer",
  phone: "1234567890",
  email: "customer@example.invalid",
  addressLine1: "10 Test Street",
  addressLine2: "",
  city: "Test City",
  state: "State",
  pinCode: "123456",
  country: "India",
};

test("address keys deduplicate case and whitespace without mixing different addresses", () => {
  assert.equal(addressKey(address), addressKey({ ...address, addressLine1: "  10   TEST STREET  ", city: "test city" }));
  assert.equal(addressKey(address), addressKey({ ...address, addressLine1: "10 Test Street, Test City, State, 123456, India", city: "", state: "", pinCode: "", country: "" }));
  assert.notEqual(addressKey(address), addressKey({ ...address, addressLine1: "11 Test Street" }));
});

test("address input requires complete valid contact and delivery details", () => {
  assert.deepEqual(parseAddress({ ...address, city: " Test City " }), address);
  assert.equal(parseAddress({ ...address, phone: "invalid" }), null);
  assert.equal(parseAddress({ ...address, pinCode: "12345" }), null);
  assert.equal(parseAddress({ ...address, city: "" }), null);
});
