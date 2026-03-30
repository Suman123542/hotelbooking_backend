const Hotel = require("../models/Hotel");
const asyncHandler = require("../middleware/asyncHandler");

const getHotels = asyncHandler(async (_req, res) => {
  const hotels = await Hotel.find().sort({ createdAt: -1 });
  res.json(
    hotels.map((hotel) => ({
      id: hotel.hotelId,
      name: hotel.name,
      rating: hotel.rating,
      location: hotel.location,
      tagline: hotel.tagline,
      about: hotel.about,
      facilities: hotel.facilities,
      priceLabel: hotel.priceLabel,
      pricePerNight: hotel.pricePerNight,
      image: hotel.image
    }))
  );
});

module.exports = {
  getHotels
};
