import assert from "node:assert/strict";
import test from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { lockCart, lockCartItems } from "./cart-variant-lock";

const testUrl = process.env.CART_LOCK_TEST_DATABASE_URL;

test("order snapshot locks serialize cart item and shipping mutations", { skip: !testUrl }, async () => {
  assert.ok(testUrl);
  const url = new URL(testUrl);
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(url.hostname), "Use an isolated local test database");
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: testUrl, max: 5 }) });
  const id = `cart-lock-test-${crypto.randomUUID()}`;
  let userId: string | undefined;
  let productId: string | undefined;

  try {
    const user = await db.user.create({ data: { email: `${id}@example.invalid` } });
    userId = user.id;
    const product = await db.product.create({ data: { name: id, slug: id, basePrice: 100 } });
    productId = product.id;
    const cart = await db.cart.create({ data: { userId, addressLine1: "Original" } });
    const item = await db.cartItem.create({ data: { cartId: cart.id, productId, quantity: 1 } });

    async function blockedUntilSnapshot(
      mutate: (tx: Prisma.TransactionClient) => Promise<unknown>,
      checkSnapshot: (tx: Prisma.TransactionClient) => Promise<void>
    ) {
      let started!: (pid: number) => void;
      const ready = new Promise<number>((resolve) => { started = resolve; });
      let mutation!: Promise<unknown>;
      await db.$transaction(async (tx) => {
        await lockCart(tx, cart.id);
        await lockCartItems(tx, cart.id);
        const [owner] = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
        mutation = db.$transaction(async (other) => {
          const [worker] = await other.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
          started(worker.pid);
          return mutate(other);
        }, { maxWait: 10000 });
        const workerPid = await Promise.race([
          ready,
          mutation.then(
            () => { throw new Error("Mutation finished before locking was checked"); },
            (error: unknown) => { throw error; }
          ),
        ]);
        let blocked = false;
        for (let attempt = 0; attempt < 40 && !blocked; attempt++) {
          const [result] = await tx.$queryRaw<{ blocked: boolean }[]>`
            SELECT ${owner.pid} = ANY(pg_blocking_pids(${workerPid})) AS blocked
          `;
          blocked = result.blocked;
          if (!blocked) await new Promise((resolve) => setTimeout(resolve, 50));
        }
        assert.equal(blocked, true, "mutation must be blocked by the snapshot transaction");
        await checkSnapshot(tx);
      }, { timeout: 15000 });
      await mutation;
    }

    await blockedUntilSnapshot(
      (tx) => tx.cartItem.update({ where: { id: item.id }, data: { quantity: 2 } }),
      async (tx) => assert.equal((await tx.cartItem.findUniqueOrThrow({ where: { id: item.id } })).quantity, 1)
    );
    assert.equal((await db.cartItem.findUniqueOrThrow({ where: { id: item.id } })).quantity, 2);

    await blockedUntilSnapshot(
      (tx) => tx.cart.update({ where: { id: cart.id }, data: { addressLine1: "Changed" } }),
      async (tx) => assert.equal((await tx.cart.findUniqueOrThrow({ where: { id: cart.id } })).addressLine1, "Original")
    );
    assert.equal((await db.cart.findUniqueOrThrow({ where: { id: cart.id } })).addressLine1, "Changed");

    await blockedUntilSnapshot(
      (tx) => tx.cartItem.create({ data: { cartId: cart.id, productId: product.id, quantity: 1 } }),
      async (tx) => assert.equal(await tx.cartItem.count({ where: { cartId: cart.id } }), 1)
    );
    assert.equal(await db.cartItem.count({ where: { cartId: cart.id } }), 2);

    await blockedUntilSnapshot(
      (tx) => tx.cartItem.delete({ where: { id: item.id } }),
      async (tx) => assert.ok(await tx.cartItem.findUnique({ where: { id: item.id } }))
    );
    assert.equal(await db.cartItem.count({ where: { cartId: cart.id } }), 1);

    await blockedUntilSnapshot(
      async (tx) => {
        await lockCart(tx, cart.id);
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        await tx.cart.update({ where: { id: cart.id }, data: { addressLine1: null } });
      },
      async (tx) => assert.equal(await tx.cartItem.count({ where: { cartId: cart.id } }), 1)
    );
    assert.equal(await db.cartItem.count({ where: { cartId: cart.id } }), 0);
  } finally {
    if (userId) await db.user.delete({ where: { id: userId } });
    if (productId) await db.product.delete({ where: { id: productId } });
    await db.$disconnect();
  }
});
