import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    title: { type: String, default: "New chat" },
    messages: [
      {
        _id: false,
        role: { type: String, enum: ["user", "assistant"], required: true },
        content: { type: String, required: true },
        // Tools the agent used to produce this answer (assistant messages only).
        steps: [
          {
            _id: false,
            id: String,
            name: String,
            args: mongoose.Schema.Types.Mixed,
            output: String,
            status: { type: String, enum: ["running", "done", "error"], default: "done" },
          },
        ],
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const Conversation = mongoose.model("Conversation", conversationSchema);
