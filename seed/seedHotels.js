require("dotenv").config();
const fs = require("fs/promises");
const path = require("path");
const connectDB = require("../src/config/db");
const Hotel = require("../src/models/Hotel");

async function seed() {
  const hotelsPath = path.join(__dirname, "..", "data", "hotels.json");
  const raw = await fs.readFile(hotelsPath, "utf8");
  const hotels = JSON.parse(raw);

  await Hotel.deleteMany({});
  await Hotel.insertMany(
    hotels.map((hotel) => ({
      hotelId: hotel.id,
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

  console.log(`Seeded ${hotels.length} hotels.`);
}

connectDB()
  .then(seed)
  .catch((error) => {
    console.error(error);
  })
  .finally(() => process.exit(0));
