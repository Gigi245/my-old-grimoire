

const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const multer = require('multer');
const auth = require('../middleware/auth');
const mongoose = require('mongoose');

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, 'images');
  },
  filename: (req, file, callback) => {
    const uniqueName = Date.now() + '-' + file.originalname.replace(/\s/g, '_');
    callback(null, uniqueName);
  },
});

const upload = multer({ storage });

// GET 
router.get('/', async (req, res) => {
  try {
    const books = await Book.find();
    res.status(200).json(books);
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve books' });
  }
});

// GET - (3 best rated books)
router.get('/bestrating', async (req, res) => {
  try {
    const books = await Book.find()
      .sort({ averageRating: -1 })
      .limit(3);

    res.status(200).json(books);
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve best-rated books' });
  }
});

//  book IDs
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid book ID' });
  }

  next();
});

// GET - (one book)
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    res.status(200).json(book);
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve book' });
  }
});

// POST
router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const bookData = JSON.parse(req.body.book);

    const newBook = new Book({
      userId: req.auth.userId,
      title: bookData.title,
      author: bookData.author,
      year: bookData.year,
      genre: bookData.genre,
      ratings: [],
      averageRating: 0,
      imageUrl: req.file
        ? `${req.protocol}://${req.get('host')}/images/${req.file.filename}`
        : '',
    });

    await newBook.save();

    res.status(201).json({ message: 'Book created successfully' });
  } catch (error) {
    res.status(400).json({ message: 'Failed to create book' });
  }
});

// PUT 
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    const existingBook = await Book.findById(req.params.id);

if (!existingBook) {
  return res.status(404).json({
    message: 'Book not found',
  });
}

if (existingBook.userId !== req.auth.userId) {
  return res.status(403).json({
    message: 'Unauthorized action',
  });
}
    const bookData = req.file
      ? JSON.parse(req.body.book)
      : req.body;

    const updates = {};

    const fields = ['title', 'author', 'year', 'genre'];

    fields.forEach((field) => {
      if (bookData[field] !== undefined) {
        updates[field] = bookData[field];
      }
    });

    if (req.file) {
      updates.imageUrl =
        `${req.protocol}://${req.get('host')}/images/${req.file.filename}`;
    }

    const book = await Book.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    res.status(200).json({ message: 'Book updated successfully' });
  } catch (error) {
    res.status(400).json({ message: 'Failed to update book' });
  }
});

// DELETE 
router.delete('/:id', auth, async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        message: 'Book not found',
      });
    }

    if (book.userId !== req.auth.userId) {
      return res.status(403).json({
        message: 'Unauthorized action',
      });
    }

    await Book.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: 'Book deleted successfully',
    });

  } catch (error) {
    res.status(500).json({
      message: 'Failed to delete book',
    });
  }
});

module.exports = router;
