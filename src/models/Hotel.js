const mongoose = require("mongoose");

const priceSchema = new mongoose.Schema(
  {
    Single: { type: Number, min: 0, required: true },
    Double: { type: Number, min: 0, required: true },
    Suite: { type: Number, min: 0, required: true }
  },
  { _id: false }
);

const hotelSchema = new mongoose.Schema(
  {
    hotelId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    rating: { type: Number, min: 0, max: 5, required: true },
    location: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    about: { type: String, required: true, trim: true },
    facilities: { type: [String], default: [] },
    priceLabel: { type: String, required: true, trim: true },
    pricePerNight: { type: priceSchema, required: true },
    image: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hotel", hotelSchema);
