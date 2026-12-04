import CartItem from "./CartItem";
import type { CartPageItem } from "./cart-types";

type Props = {
  items: CartPageItem[];
  onIncrease: (itemId: string, quantity: number) => void;
  onDecrease: (itemId: string, quantity: number) => void;
  onRemove: (itemId: string) => void;
};

export default function CartList({
  items,
  onIncrease,
  onDecrease,
  onRemove,
}: Props) {
  return (
    <ul aria-label="Items in your cart" className="space-y-4">
      {items.map((item) => (
        <li key={item.id}>
          <CartItem
            item={item}
            onIncrease={() =>
              onIncrease(item.id, item.quantity)
            }
            onDecrease={() =>
              onDecrease(item.id, item.quantity)
            }
            onRemove={() => onRemove(item.id)}
          />
        </li>
      ))}
    </ul>
  );
}