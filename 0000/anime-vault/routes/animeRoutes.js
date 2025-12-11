const express = require('express');
const mongoose = require('mongoose');
const Anime = require('../models/Anime');

// Middleware to check database connection (non-blocking for now)
function checkDatabaseConnection(req, res, next) {
  // Allow requests even if DB is not connected (for debugging)
  // if (mongoose.connection.readyState !== 1) {
  //   return res.status(503).json({ 
  //     message: 'Database not connected', 
  //     error: 'Please wait for the database connection to be established' 
  //   });
  // }
  next();
}

function validateAnimePayload(payload, isUpdate = false) {
  const errors = [];
  const { title, cover, episodesWatched, totalEpisodes, status, rating } = payload;
  const STATUSES = ['Watching', 'Completed', 'Plan to Watch'];
  if (!isUpdate || cover !== undefined) {
    if (cover !== undefined && cover !== '' && typeof cover !== 'string') errors.push('cover must be a string URL');
    if (cover !== undefined && cover !== '' && typeof cover === 'string' && !/^https?:\/\//i.test(cover)) {
      errors.push('cover must be a valid URL starting with http:// or https://');
    }
  }

  if (!isUpdate || title !== undefined) {
    if (typeof title !== 'string' || title.trim().length === 0) errors.push('title must be a non-empty string');
  }
  if (!isUpdate || episodesWatched !== undefined) {
    if (typeof episodesWatched !== 'number' || episodesWatched < 0) errors.push('episodesWatched must be a non-negative number');
  }
  if (!isUpdate || totalEpisodes !== undefined) {
    if (typeof totalEpisodes !== 'number' || totalEpisodes < 0) errors.push('totalEpisodes must be a non-negative number');
  }
  if (!isUpdate || status !== undefined) {
    if (status !== undefined && !STATUSES.includes(status)) errors.push('status is invalid');
  }
  if (!isUpdate || rating !== undefined) {
    if (rating !== undefined && (typeof rating !== 'number' || rating < 1 || rating > 10)) errors.push('rating must be between 1 and 10');
  }
  if ((typeof episodesWatched === 'number') && (typeof totalEpisodes === 'number') && episodesWatched > totalEpisodes) {
    errors.push('episodesWatched cannot exceed totalEpisodes');
  }
  return errors;
}

const router = express.Router();

// Create
router.post('/anime', checkDatabaseConnection, async (req, res) => {
  try {
    const errors = validateAnimePayload(req.body, false);
    if (errors.length) return res.status(400).json({ message: 'Validation failed', errors });
    const anime = await Anime.create(req.body);
    console.log(`✅ Created anime: ${anime.title} (ID: ${anime._id})`);
    res.status(201).json(anime);
  } catch (err) {
    console.error('❌ Error creating anime:', err.message);
    res.status(400).json({ message: err.message });
  }
});

// Read all with optional search and sort
router.get('/anime', checkDatabaseConnection, async (req, res) => {
  try {
    const { status, q, sort } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (q) filter.title = { $regex: String(q), $options: 'i' };

    // Sorting: e.g., title:asc, rating:desc, createdAt:desc (default)
    let sortSpec = { createdAt: -1 };
    if (sort) {
      const [key, dir] = String(sort).split(':');
      const direction = dir === 'asc' ? 1 : -1;
      sortSpec = { [key]: direction };
    }

    const list = await Anime.find(filter).sort(sortSpec);
    console.log(`📖 Fetched ${list.length} anime entries`);
    res.json(list);
  } catch (err) {
    console.error('❌ Error fetching anime:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// Update by ID
router.put('/anime/:id', checkDatabaseConnection, async (req, res) => {
  try {
    const errors = validateAnimePayload(req.body, true);
    if (errors.length) return res.status(400).json({ message: 'Validation failed', errors });
    const updated = await Anime.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: 'Anime not found' });
    console.log(`✅ Updated anime: ${updated.title} (ID: ${updated._id})`);
    res.json(updated);
  } catch (err) {
    console.error('❌ Error updating anime:', err.message);
    res.status(400).json({ message: err.message });
  }
});

// Delete by ID
router.delete('/anime/:id', checkDatabaseConnection, async (req, res) => {
  try {
    const deleted = await Anime.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Anime not found' });
    console.log(`✅ Deleted anime: ${deleted.title} (ID: ${deleted._id})`);
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    console.error('❌ Error deleting anime:', err.message);
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;


