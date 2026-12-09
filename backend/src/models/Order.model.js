import mongoose from "mongoose";

// Describes an "order" in MongoDB. Sample data comes from the seed script.
const orderSchema = new mongoose.Schema(
  {
    // The customer who placed the order (a link to a document in the users collection).
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // The products in this order. Name and price are copied in, so the order keeps its
    // original values even if the product changes later.
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        quantity: Number,
        price: Number, // Price of ONE item.
      },
    ],
    total: { type: Number, required: true }, // Sum of price x quantity for all items.
    status: { type: String, enum: ["pending", "shipped", "delivered", "cancelled"], default: "pending" },
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt.
);

export const Order = mongoose.model("Order", orderSchema);
