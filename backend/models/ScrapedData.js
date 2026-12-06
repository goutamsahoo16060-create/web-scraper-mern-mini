const mongoose = require('mongoose');

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const linkSchema = new mongoose.Schema(
  {
    text: { type: String, trim: true, default: '' },
    href: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const scrapedDataSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      validate: {
        validator: isValidHttpUrl,
        message: 'Please provide a valid http or https URL',
      },
    },
    title: {
      type: String,
      default: '',
      trim: true,
    },
    metaDescription: {
      type: String,
      default: '',
      trim: true,
    },
    headings: {
      type: [String],
      default: [],
    },
    links: {
      type: [linkSchema],
      default: [],
    },
    scrapedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'scraped_data',
  }
);

module.exports = mongoose.model('ScrapedData', scrapedDataSchema);
