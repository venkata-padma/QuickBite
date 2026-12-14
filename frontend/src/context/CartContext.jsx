import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { orderService } from "../services/orderService.js";
import { useAuth } from "../hooks/useAuth.js";
import AddToCartAnimation from "../components/animations/AddToCartAnimation.jsx";

export const CartContext = createContext(null);

const EMPTY_CART = {
  cart: { restaurant: null, items: [] },
  summary: { subtotal: 0, deliveryFee: 0, tax: 0, totalAmount: 0 },
};

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [cartState, setCartState] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [replacePrompt, setReplacePrompt] = useState(null);

  const cartIconRef = useRef(null);
  const [flyingItems, setFlyingItems] = useState([]);
  const [cartBounceKey, setCartBounceKey] = useState(0);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated || user?.role !== "customer") {
      setCartState(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const data = await orderService.getCart();
      setCartState(data);
    } catch {
      setCartState(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.role]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const triggerCartBounce = useCallback(() => {
    setCartBounceKey((prev) => prev + 1);
  }, []);

  const triggerFlyToCart = useCallback(
    (sourceEl, image) => {
      const targetEl = cartIconRef.current;
      if (!sourceEl || !targetEl) {
        triggerCartBounce();
        return;
      }

      const startRect = sourceEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      if (targetRect.width === 0 && targetRect.height === 0) {
        triggerCartBounce();
        return;
      }

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry = {
        id,
        image,
        startX: startRect.left + startRect.width / 2,
        startY: startRect.top + startRect.height / 2,
        targetX: targetRect.left + targetRect.width / 2,
        targetY: targetRect.top + targetRect.height / 2,
      };

      setFlyingItems((prev) => [...prev, entry]);

      setTimeout(() => {
        triggerCartBounce();
      }, 540);

      setTimeout(() => {
        setFlyingItems((prev) => prev.filter((item) => item.id !== id));
      }, 720);
    },
    [triggerCartBounce]
  );

  const addItem = async (foodId, quantity = 1, replaceCart = false) => {
    try {
      const data = await orderService.addToCart({ foodId, quantity, replaceCart });
      setCartState(data);
      setReplacePrompt(null);
      return { added: true };
    } catch (error) {
      if (error.response?.status === 409 && error.response?.data?.data?.requiresReplace) {
        setReplacePrompt({
          foodId,
          quantity,
          message: error.response.data.message,
          currentRestaurantName: error.response.data.data.currentRestaurantName,
          newRestaurantName: error.response.data.data.newRestaurantName,
        });
        return { added: false, requiresReplace: true };
      }
      throw error;
    }
  };

  const confirmReplaceCart = async () => {
    if (!replacePrompt) return;
    const res = await addItem(replacePrompt.foodId, replacePrompt.quantity, true);
    if (res?.added) {
      triggerCartBounce();
    }
    return res;
  };

  const cancelReplaceCart = () => setReplacePrompt(null);

  const updateQuantity = async (foodId, quantity) => {
    const data = await orderService.updateCartItem(foodId, quantity);
    setCartState(data);
    triggerCartBounce();
  };

  const removeItem = async (foodId) => {
    const data = await orderService.removeCartItem(foodId);
    setCartState(data);
  };

  const clearCart = async () => {
    const data = await orderService.clearCart();
    setCartState(data);
  };

  const itemCount = (cartState.cart?.items || []).reduce(
    (sum, item) => sum + (item.quantity || 0),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart: cartState.cart,
        summary: cartState.summary,
        itemCount,
        loading,
        replacePrompt,
        cartIconRef,
        cartBounceKey,
        triggerFlyToCart,
        triggerCartBounce,
        fetchCart,
        addItem,
        confirmReplaceCart,
        cancelReplaceCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
      <AddToCartAnimation flyingItems={flyingItems} />
    </CartContext.Provider>
  );
}
