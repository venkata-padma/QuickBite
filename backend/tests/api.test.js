import crypto from "crypto";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Payment from "../src/models/Payment.js";

let mongoServer;
let adminToken;
let ownerToken;
let partnerToken;
let customerToken;
let customerCookies;

let restaurantId;
let categoryId;
let foodAvailableId;
let foodUnavailableId;
let addressId;
let orderId;
let deliveryId;

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_ACCESS_SECRET = "test_access_secret_key_quickbite";
  process.env.JWT_REFRESH_SECRET = "test_refresh_secret_key_quickbite";
  process.env.RAZORPAY_KEY_SECRET = "test_razorpay_secret";

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  // Provision an admin securely directly in DB
  await User.create({
    name: "Platform Admin",
    email: "admin@test.com",
    password: "Password@123",
    role: "admin",
  });
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("QuickBite Full-Stack API Integration Tests", () => {
  it("prevents public registration with admin role", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "Sneaky Admin",
      email: "sneaky@test.com",
      password: "Password@123",
      role: "admin",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("registers customer, restaurant_owner, delivery_partner and logs in admin", async () => {
    const custRes = await request(app).post("/api/v1/auth/register").send({
      name: "Customer One",
      email: "cust@test.com",
      password: "Password@123",
      role: "customer",
      phone: "9999999991",
    });
    expect(custRes.status).toBe(201);
    expect(custRes.body.data.user.password).toBeUndefined();
    customerToken = custRes.body.data.accessToken;
    customerCookies = custRes.headers["set-cookie"];

    const ownerRes = await request(app).post("/api/v1/auth/register").send({
      name: "Owner One",
      email: "owner@test.com",
      password: "Password@123",
      role: "restaurant_owner",
      phone: "9999999992",
    });
    expect(ownerRes.status).toBe(201);
    ownerToken = ownerRes.body.data.accessToken;

    const partnerRes = await request(app).post("/api/v1/auth/register").send({
      name: "Rider One",
      email: "rider@test.com",
      password: "Password@123",
      role: "delivery_partner",
      phone: "9999999993",
    });
    expect(partnerRes.status).toBe(201);
    partnerToken = partnerRes.body.data.accessToken;

    const adminLogin = await request(app).post("/api/v1/auth/login").send({
      email: "admin@test.com",
      password: "Password@123",
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.accessToken;
  });

  it("refreshes access token via HttpOnly cookie and enforces RBAC", async () => {
    const refreshRes = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", customerCookies);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    customerToken = refreshRes.body.data.accessToken;

    // Customer cannot access admin routes
    const forbidden = await request(app)
      .get("/api/v1/admin/stats")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);
  });

  it("creates restaurant, requires admin approval, and creates categories & foods", async () => {
    const restRes = await request(app)
      .post("/api/v1/restaurants")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        name: "Spice Courtyard",
        description: "Authentic curries",
        cuisineTypes: ["Indian", "Biryani"],
        address: {
          street: "12 MG Road",
          city: "Bengaluru",
          state: "KA",
          postalCode: "560001",
        },
        deliveryFee: 30,
        minOrderAmount: 100,
      });
    expect(restRes.status).toBe(201);
    expect(restRes.body.data.restaurant.isApproved).toBe(false);
    restaurantId = restRes.body.data.restaurant._id;

    // Public list shouldn't show unapproved restaurant
    const pubBefore = await request(app).get("/api/v1/restaurants");
    expect(pubBefore.body.data.restaurants.length).toBe(0);

    // Admin approves restaurant
    const approveRes = await request(app)
      .patch(`/api/v1/admin/restaurants/${restaurantId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isApproved: true });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.restaurant.isApproved).toBe(true);

    const catRes = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Mains" });
    expect(catRes.status).toBe(201);
    categoryId = catRes.body.data.category._id;

    const food1 = await request(app)
      .post("/api/v1/foods")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        category: categoryId,
        name: "Paneer Tikka Masala",
        price: 250,
        isVeg: true,
        isAvailable: true,
      });
    expect(food1.status).toBe(201);
    foodAvailableId = food1.body.data.food._id;

    const food2 = await request(app)
      .post("/api/v1/foods")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        category: categoryId,
        name: "Sold Out Special",
        price: 180,
        isAvailable: false,
      });
    expect(food2.status).toBe(201);
    foodUnavailableId = food2.body.data.food._id;
  });

  it("handles cart rules, rejects unavailable food, and places idempotent order with server pricing", async () => {
    const unavailRes = await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ foodId: foodUnavailableId, quantity: 1 });
    expect(unavailRes.status).toBe(400);

    const cartAdd = await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ foodId: foodAvailableId, quantity: 2 });
    expect(cartAdd.status).toBe(200);
    // 2 * 250 = 500 subtotal, 30 delivery, 25 tax = 555 total
    expect(cartAdd.body.data.summary.subtotal).toBe(500);
    expect(cartAdd.body.data.summary.totalAmount).toBe(555);

    const addrRes = await request(app)
      .post("/api/v1/users/addresses")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        label: "Home",
        fullName: "Customer One",
        phone: "9999999991",
        street: "100 Feet Road",
        city: "Bengaluru",
        state: "KA",
        postalCode: "560038",
      });
    expect(addrRes.status).toBe(201);
    addressId = addrRes.body.data.address._id;

    const idempKey = "idem-test-key-12345";
    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        addressId,
        paymentMethod: "SIMULATED",
        idempotencyKey: idempKey,
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.order.totalAmount).toBe(555);
    orderId = orderRes.body.data.order._id;

    // Duplicate checkout with same idempotencyKey returns existing order without creating a second one
    const dupRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        addressId,
        paymentMethod: "SIMULATED",
        idempotencyKey: idempKey,
      });
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.duplicate).toBe(true);
    expect(dupRes.body.data.order._id).toBe(orderId);
  });

  it("verifies simulated payment and prevents duplicate payment processing", async () => {
    const payRes = await request(app)
      .post("/api/v1/payments/verify-simulated")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ orderId, outcome: "SUCCESS" });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.payment.status).toBe("PAID");

    const dupPay = await request(app)
      .post("/api/v1/payments/verify-simulated")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ orderId, outcome: "SUCCESS" });
    expect(dupPay.status).toBe(400);
  });

  it("verifies Razorpay HMAC signature on backend", async () => {
    // Add item & create a RAZORPAY order
    await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ foodId: foodAvailableId, quantity: 1 });

    const rzpOrderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        addressId,
        paymentMethod: "RAZORPAY",
        idempotencyKey: "idem-rzp-test-999",
      });
    expect(rzpOrderRes.status).toBe(201);
    const rzpOrderIdDb = rzpOrderRes.body.data.order._id;

    await Payment.findOneAndUpdate(
      { order: rzpOrderIdDb },
      { razorpayOrderId: "order_rzp_mock_123" }
    );

    const paymentId = "pay_rzp_mock_456";
    const signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`order_rzp_mock_123|${paymentId}`)
      .digest("hex");

    const verifyRes = await request(app)
      .post("/api/v1/payments/verify-razorpay")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        orderId: rzpOrderIdDb,
        razorpay_order_id: "order_rzp_mock_123",
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.payment.status).toBe("PAID");
  });

  it("enforces full order & delivery lifecycle transitions", async () => {
    // Reject invalid skip PENDING -> READY_FOR_PICKUP
    const invalid = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ status: "READY_FOR_PICKUP" });
    expect(invalid.status).toBe(400);

    for (const nextStatus of ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP"]) {
      const res = await request(app)
        .patch(`/api/v1/orders/${orderId}/status`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({ status: nextStatus });
      expect(res.status).toBe(200);
      expect(res.body.data.order.status).toBe(nextStatus);
    }

    // Delivery partner sees available delivery & accepts it
    const availRes = await request(app)
      .get("/api/v1/deliveries/available")
      .set("Authorization", `Bearer ${partnerToken}`);
    expect(availRes.status).toBe(200);
    expect(availRes.body.data.deliveries.length).toBeGreaterThan(0);
    deliveryId = availRes.body.data.deliveries[0]._id;

    const acceptRes = await request(app)
      .post(`/api/v1/deliveries/${deliveryId}/accept`)
      .set("Authorization", `Bearer ${partnerToken}`);
    expect(acceptRes.status).toBe(200);

    for (const step of ["PICKED_UP", "OUT_FOR_DELIVERY", "DELIVERED"]) {
      const stepRes = await request(app)
        .patch(`/api/v1/deliveries/${deliveryId}/status`)
        .set("Authorization", `Bearer ${partnerToken}`)
        .send({ status: step });
      expect(stepRes.status).toBe(200);
      expect(stepRes.body.data.order.status).toBe(step);
    }
  });
});
