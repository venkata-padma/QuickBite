import { useContext } from "react";
import { CartContext } from "../context/CartContext.jsx";

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside a CartProvider");
  }
  return ctx;
};
