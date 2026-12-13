import api from "./api.js";

const loadRazorpayScript = () => {
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const paymentService = {
  createPaymentSession: async (orderId) => {
    const { data } = await api.post(`/payments/create/${orderId}`);
    return data.data;
  },
  verifySimulatedPayment: async (payload) => {
    const { data } = await api.post("/payments/verify-simulated", payload);
    return data.data;
  },
  verifyRazorpayPayment: async (payload) => {
    const { data } = await api.post("/payments/verify-razorpay", payload);
    return data.data;
  },
  getOrderPayment: async (orderId) => {
    const { data } = await api.get(`/payments/order/${orderId}`);
    return data.data.payment;
  },
  /**
   * Creates a backend Razorpay order, opens the Razorpay Checkout popup,
   * and verifies the HMAC signature on the backend upon completion.
   */
  openRazorpayCheckout: async ({ order, prefill = {} }) => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      throw new Error("Unable to load Razorpay Checkout SDK. Check your internet connection.");
    }

    const session = await paymentService.createPaymentSession(order._id);

    return new Promise((resolve, reject) => {
      const rzp = new window.Razorpay({
        key: session.keyId,
        amount: session.amount,
        currency: session.currency,
        name: "QuickBite",
        description: `Order ${session.orderNumber}`,
        order_id: session.razorpayOrderId,
        prefill,
        theme: { color: "#B94E32" },
        handler: async (response) => {
          try {
            const verified = await paymentService.verifyRazorpayPayment({
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            resolve({ status: "PAID", verified });
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => resolve({ status: "DISMISSED" }),
        },
      });

      rzp.on("payment.failed", (resp) => {
        reject(new Error(resp.error?.description || "Razorpay payment failed"));
      });

      rzp.open();
    });
  },
};
