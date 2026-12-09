import mongoose from "mongoose";

// Describes what a "conversation" looks like in MongoDB: a title plus the list of messages.
const conversationSchema = new mongoose.Schema(
  {
    title: { type: String, default: "New chat" }, // Shown in the sidebar (we use the first question).
    messages: [
      {
        _id: false, // Messages don't need their own id.
        role: { type: String, enum: ["user", "assistant"], required: true }, // Who wrote it.
        content: { type: String, required: true }, // The message text.
        // Tools the agent used to produce this answer (assistant messages only).
        steps: [
          {
            _id: false,
            id: String, // Id of the tool call.
            name: String, // Tool name, e.g. "search_documents".
            args: mongoose.Schema.Types.Mixed, // The input given to the tool (any shape).
            output: String, // A short preview of what the tool returned.
            status: { type: String, enum: ["running", "done", "error"], default: "done" },
          },
        ],
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt.
);

export const Conversation = mongoose.model("Conversation", conversationSchema);
