const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const mongoose = require('mongoose');
const ScrapedData = require('../models/ScrapedData');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

function normalizeAndValidateUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return null;
  }
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveHref(rawHref, baseUrl) {
  if (!rawHref) return '';
  try {
    return new URL(rawHref, baseUrl).toString();
  } catch {
    return rawHref;
  }
}

// POST /api/scrape
router.post('/', async (req, res, next) => {
  try {
    const targetUrl = normalizeAndValidateUrl(req.body?.url);
    if (!targetUrl) {
      return res.status(400).json({
        message: 'Please provide a valid URL starting with http:// or https://',
      });
    }

    let response;
    try {
      response = await axios.get(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        timeout: 15000,
        maxRedirects: 5,
      });
    } catch (fetchErr) {
      const status = fetchErr.response?.status;
      const reason = status
        ? `Target URL responded with status ${status}`
        : fetchErr.code === 'ECONNABORTED'
          ? 'Request timed out while fetching the URL'
          : 'Failed to fetch the target URL';
      return res.status(502).json({ message: reason });
    }

    const html = typeof response.data === 'string' ? response.data : String(response.data || '');
    const $ = cheerio.load(html);

    const title = $('title').first().text().replace(/\s+/g, ' ').trim();

    const metaDescription = (
      $('meta[name="description"]').attr('content') ||
      $('meta[property="og:description"]').attr('content') ||
      ''
    )
      .replace(/\s+/g, ' ')
      .trim();

    const headings = [];
    $('h1, h2').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text) {
        headings.push(text);
      }
    });

    const links = [];
    const seenHrefs = new Set();
    $('a[href]').each((_, el) => {
      if (links.length >= 20) return false;
      const rawHref = $(el).attr('href')?.trim();
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) {
        return;
      }
      const href = resolveHref(rawHref, targetUrl);
      if (seenHrefs.has(href)) return;
      seenHrefs.add(href);

      const text = $(el).text().replace(/\s+/g, ' ').trim() || href;
      links.push({ text, href });
    });

    const record = await ScrapedData.create({
      userId: req.user._id,
      url: targetUrl,
      title,
      metaDescription,
      headings,
      links,
    });

    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

// GET /api/scrape
router.get('/', async (req, res, next) => {
  try {
    const records = await ScrapedData.find({ userId: req.user._id }).sort({ scrapedAt: -1 });
    res.status(200).json(records);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/scrape/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid record ID' });
    }

    const deleted = await ScrapedData.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Scraped record not found' });
    }

    res.status(200).json({ message: 'Record deleted successfully', id: deleted._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
