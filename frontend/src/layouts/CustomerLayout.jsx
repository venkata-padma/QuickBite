import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar.jsx";
import Footer from "../components/layout/Footer.jsx";
import Modal from "../components/common/Modal.jsx";
import Button from "../components/common/Button.jsx";
import { useCart } from "../hooks/useCart.js";

export default function CustomerLayout() {
  const { replacePrompt, confirmReplaceCart, cancelReplaceCart } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />

      <Modal
        isOpen={Boolean(replacePrompt)}
        onClose={cancelReplaceCart}
        title="Replace Cart Items?"
      >
        <p className="text-sm text-muted leading-relaxed mb-6">
          {replacePrompt?.message ||
            "Your cart contains items from another restaurant. Clear it and add this item?"}
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={cancelReplaceCart}>
            Keep Current Cart
          </Button>
          <Button onClick={confirmReplaceCart}>Clear & Add Item</Button>
        </div>
      </Modal>
    </div>
  );
}
