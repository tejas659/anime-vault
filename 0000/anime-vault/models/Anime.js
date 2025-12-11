const mongoose = require('mongoose');

const VALID_STATUSES = ['Watching', 'Completed', 'Plan to Watch'];

const AnimeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    cover: { type: String, trim: true },
    episodesWatched: { type: Number, required: true, min: 0 },
    totalEpisodes: { type: Number, required: true, min: 0 },
    status: { type: String, enum: VALID_STATUSES, default: 'Plan to Watch' },
    rating: { type: Number, min: 1, max: 10 },
  },
  { 
    timestamps: true,
    collection: 'animes' // Explicitly set collection name
  }
);

module.exports = mongoose.model('Anime', AnimeSchema);


