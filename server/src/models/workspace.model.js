import mongoose from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    owner: {
      required: true,
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    members: [
      {
        user: {
          required: true,
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        role: {
          type: String,
          required: true,
          default: "member",
          enum: ["admin", "member"],
        },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_, ret) => {
        if (ret._id) {
          ret.id = ret._id.toString();
          delete ret._id;
        }
      },
    },
  },
);

workspaceSchema.index({ "members.user": 1 });
export const Workspace = mongoose.model("Workspace", workspaceSchema);
