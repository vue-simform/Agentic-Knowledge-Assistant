import mongoose from "mongoose";

// Describes a "product" in MongoDB. Sample data comes from the seed script.
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true }, // e.g. "Accessories" or "Audio".
    price: { type: Number, required: true },
    stock: { type: Number, default: 0 }, // How many are available (0 = out of stock).
    description: String,
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt.
);

export const Product = mongoose.model("Product", productSchema);
