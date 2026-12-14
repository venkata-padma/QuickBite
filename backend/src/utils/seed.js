import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Category from "../models/Category.js";
import Food from "../models/Food.js";
import Address from "../models/Address.js";

dotenv.config();

const seedDatabase = async () => {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error("MONGODB_URI is required in backend/.env to run seed.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB for seeding...");

  const demoPassword = process.env.SEED_DEMO_PASSWORD || "QuickBite@123";
  const adminEmail = process.env.ADMIN_EMAIL || "admin@quickbite.local";

  // Clear existing demo collections only if explicitly empty or reset requested
  await Promise.all([
    User.deleteMany({}),
    Restaurant.deleteMany({}),
    Category.deleteMany({}),
    Food.deleteMany({}),
    Address.deleteMany({}),
  ]);

  const [admin, owner1, owner2, partner, customer] = await User.create([
    {
      name: "QuickBite Admin",
      email: adminEmail,
      password: demoPassword,
      role: "admin",
      phone: "+91 90000 00001",
    },
    {
      name: "Rohan Kapoor",
      email: "owner1@quickbite.local",
      password: demoPassword,
      role: "restaurant_owner",
      phone: "+91 90000 00002",
    },
    {
      name: "Meera Iyer",
      email: "owner2@quickbite.local",
      password: demoPassword,
      role: "restaurant_owner",
      phone: "+91 90000 00003",
    },
    {
      name: "Vikram Rider",
      email: "rider@quickbite.local",
      password: demoPassword,
      role: "delivery_partner",
      phone: "+91 90000 00004",
      deliveryProfile: {
        vehicleType: "Scooter",
        vehicleNumber: "KA-01-QB-4582",
        isAvailable: true,
      },
    },
    {
      name: "Ananya Verma",
      email: "customer@quickbite.local",
      password: demoPassword,
      role: "customer",
      phone: "+91 90000 00005",
    },
  ]);

  await Address.create({
    user: customer._id,
    label: "Home",
    fullName: customer.name,
    phone: customer.phone,
    street: "42 Indiranagar 100 Feet Road",
    apartment: "Apt 4B",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560038",
    landmark: "Near Metro Station",
    isDefault: true,
  });

  const [rest1, rest2] = await Restaurant.create([
    {
      owner: owner1._id,
      name: "Saffron Hearth Kitchen",
      slug: "saffron-hearth-kitchen",
      description: "Slow-cooked regional curries, clay-oven rotis, and aromatic dum biryanis.",
      cuisineTypes: ["Indian", "Biryani"],
      banner:
        "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1200&q=80",
      logo:
        "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=80",
      phone: "+91 80400 11223",
      email: "kitchen@saffronhearth.local",
      address: {
        street: "18 Church Street",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560001",
      },
      deliveryFee: 30,
      minOrderAmount: 149,
      estimatedDeliveryTime: "25-35 mins",
      rating: 4.7,
      numReviews: 18,
      totalOrders: 64,
      isOpen: true,
      isApproved: true,
      isActive: true,
      commissionRate: 15,
    },
    {
      owner: owner2._id,
      name: "Forno Antico Pizzeria",
      slug: "forno-antico-pizzeria",
      description: "Wood-fired sourdough pizzas, handmade pastas, and classic tiramisu.",
      cuisineTypes: ["Italian", "Pizza", "Desserts"],
      banner:
        "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80",
      logo:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=80",
      phone: "+91 80400 44556",
      email: "ciao@fornoantico.local",
      address: {
        street: "77 Koramangala 4th Block",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560034",
      },
      deliveryFee: 25,
      minOrderAmount: 199,
      estimatedDeliveryTime: "30-40 mins",
      rating: 4.6,
      numReviews: 12,
      totalOrders: 41,
      isOpen: true,
      isApproved: true,
      isActive: true,
      commissionRate: 15,
    },
  ]);

  const [catBiryani, catCurries, catPizza, catDesserts] = await Category.create([
    { restaurant: rest1._id, name: "Dum Biryanis", slug: "dum-biryanis", sortOrder: 1 },
    { restaurant: rest1._id, name: "Signature Curries", slug: "signature-curries", sortOrder: 2 },
    { restaurant: rest2._id, name: "Wood-Fired Pizzas", slug: "wood-fired-pizzas", sortOrder: 1 },
    { restaurant: rest2._id, name: "Artisan Desserts", slug: "artisan-desserts", sortOrder: 2 },
  ]);

  await Food.create([
    {
      restaurant: rest1._id,
      category: catBiryani._id,
      name: "Awadhi Paneer Dum Biryani",
      description: "Aged basmati rice layered with spiced cottage cheese, saffron, and mint.",
      price: 299,
      discountPrice: 269,
      image:
        "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
      videoUrl: "/videos/curry-wok.mp4",
      isVeg: true,
      isPopular: true,
      rating: 4.8,
      totalOrdered: 42,
    },
    {
      restaurant: rest1._id,
      category: catCurries._id,
      name: "Smoked Butter Chicken",
      description: "Tandoor-charred chicken simmered in rich tomato and fenugreek gravy.",
      price: 349,
      image:
        "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
      videoUrl: "/videos/curry-wok.mp4",
      isVeg: false,
      isPopular: true,
      rating: 4.9,
      totalOrdered: 55,
    },
    {
      restaurant: rest2._id,
      category: catPizza._id,
      name: "Margherita Classica",
      description: "San Marzano tomatoes, fior di latte mozzarella, fresh basil, olive oil.",
      price: 399,
      discountPrice: 349,
      image:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
      videoUrl: "/videos/pizza-serve.mp4",
      isVeg: true,
      isPopular: true,
      rating: 4.7,
      totalOrdered: 38,
    },
    {
      restaurant: rest2._id,
      category: catDesserts._id,
      name: "Espresso Tiramisu",
      description: "Mascarpone cream layered with espresso-soaked savoiardi biscuits.",
      price: 229,
      image:
        "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80",
      videoUrl: "/videos/dessert.mp4",
      isVeg: true,
      isPopular: true,
      rating: 4.8,
      totalOrdered: 29,
    },
  ]);

  console.log("Seed completed successfully.");
  console.log("Demo accounts created (password from SEED_DEMO_PASSWORD or default):");
  console.log(`- Admin: ${admin.email}`);
  console.log(`- Owner 1: ${owner1.email}`);
  console.log(`- Owner 2: ${owner2.email}`);
  console.log(`- Delivery Partner: ${partner.email}`);
  console.log(`- Customer: ${customer.email}`);

  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
