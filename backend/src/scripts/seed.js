// Seed script: fills the database with sample users, products and orders so the AI has data to query.
// Run it with `pnpm seed` (inside the backend folder). WARNING: it first DELETES the existing users, products and orders.
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/User.model.js";
import { Product } from "../models/Product.model.js";
import { Order } from "../models/Order.model.js";

// Sample users (a mix of admin, staff and customers).
const users = [
  { name: "Aarav Patel", email: "aarav.patel@example.com", role: "admin", city: "Ahmedabad" },
  { name: "Diya Shah", email: "diya.shah@example.com", role: "staff", city: "Surat" },
  { name: "Rohan Mehta", email: "rohan.mehta@example.com", role: "customer", city: "Mumbai" },
  { name: "Isha Verma", email: "isha.verma@example.com", role: "customer", city: "Delhi" },
  { name: "Kabir Singh", email: "kabir.singh@example.com", role: "customer", city: "Ahmedabad" },
  { name: "Meera Nair", email: "meera.nair@example.com", role: "customer", city: "Bengaluru" },
  { name: "Neil Joshi", email: "neil.joshi@example.com", role: "customer", city: "Pune" },
  { name: "Sara Khan", email: "sara.khan@example.com", role: "staff", city: "Mumbai" },
  { name: "Vihaan Desai", email: "vihaan.desai@example.com", role: "customer", city: "Surat" },
  { name: "Anaya Iyer", email: "anaya.iyer@example.com", role: "customer", city: "Chennai" },
];

// Sample products. A stock of 0 means "out of stock".
const products = [
  { name: "Wireless Mouse", category: "Accessories", price: 799, stock: 120, description: "2.4GHz ergonomic wireless mouse" },
  { name: "Mechanical Keyboard", category: "Accessories", price: 3499, stock: 45, description: "RGB mechanical keyboard, blue switches" },
  { name: "USB-C Hub", category: "Accessories", price: 1999, stock: 0, description: "7-in-1 USB-C hub with HDMI" },
  { name: "27-inch Monitor", category: "Displays", price: 15999, stock: 18, description: "27 inch QHD IPS monitor" },
  { name: "Laptop Stand", category: "Accessories", price: 1299, stock: 60, description: "Adjustable aluminium laptop stand" },
  { name: "Noise Cancelling Headphones", category: "Audio", price: 8999, stock: 25, description: "Over-ear ANC headphones" },
  { name: "Bluetooth Speaker", category: "Audio", price: 2499, stock: 0, description: "Portable waterproof speaker" },
  { name: "Webcam 1080p", category: "Video", price: 2799, stock: 33, description: "Full HD webcam with microphone" },
  { name: "Gaming Laptop", category: "Computers", price: 89999, stock: 7, description: "15.6 inch, 16GB RAM, RTX graphics" },
  { name: "Office Chair", category: "Furniture", price: 11999, stock: 14, description: "Ergonomic mesh office chair" },
  { name: "Standing Desk", category: "Furniture", price: 21999, stock: 5, description: "Electric height-adjustable desk" },
  { name: "External SSD 1TB", category: "Storage", price: 7499, stock: 52, description: "Portable NVMe SSD, 1TB" },
];

// "delivered" is listed 3 times so it is picked more often than the other statuses.
const statuses = ["pending", "shipped", "delivered", "delivered", "delivered", "cancelled"];
// Returns the date that was n days ago (used to spread orders over the last 90 days).
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// Deterministic pseudo-random so re-seeding gives the same data
let seed = 42;
// Returns a number between 0 and 1. It always starts from 42, so the sequence is always the same.
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// Picks a random item from an array.
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

async function run() {
  await mongoose.connect(env.mongodbUri, { dbName: env.dbName });
  // Clear the old sample data first, so running the script twice doesn't create duplicates.
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({})]);

  const createdUsers = await User.insertMany(users);
  const createdProducts = await Product.insertMany(products);
  // Only customers place orders.
  const customers = createdUsers.filter((u) => u.role === "customer");

  // Create 30 random orders.
  const orders = Array.from({ length: 30 }, () => {
    // Each order has 1 to 3 different products, each with a quantity of 1 to 3.
    const items = Array.from({ length: 1 + Math.floor(rand() * 3) }, () => {
      const p = pick(createdProducts);
      return { product: p._id, name: p.name, quantity: 1 + Math.floor(rand() * 3), price: p.price };
    });
    return {
      user: pick(customers)._id,
      items,
      total: items.reduce((s, i) => s + i.price * i.quantity, 0), // Add up price x quantity for every item.
      status: pick(statuses),
      createdAt: daysAgo(Math.floor(rand() * 90)), // A random day within the last 90 days.
    };
  });
  // timestamps: false stops Mongoose from overwriting the createdAt dates we set above.
  await Order.insertMany(orders, { timestamps: false });

  console.log(`[seed] ${createdUsers.length} users, ${createdProducts.length} products, ${orders.length} orders`);
  await mongoose.disconnect();
}

// Run the script; if anything fails, print the error and exit with a failure code.
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
