import { useState, useEffect, useMemo } from 'react';
import api from '../api/axios';
import ScrapedCard from '../components/ScrapedCard';

export default function DashboardPage() {
  const [url, setUrl] = useState('');
  const [records, setRecords] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    const fetchHistory = async () => {
      try {
        const { data } = await api.get('/scrape');
        if (active) {
          setRecords(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load scraped history.');
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    };
    fetchHistory();
    return () => {
      active = false;
    };
  }, []);

  const handleScrape = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError('Please enter a URL to scrape.');
      return;
    }

    setScraping(true);
    try {
      const { data } = await api.post('/scrape', { url: trimmedUrl });
      setRecords((prev) => [data, ...prev]);
      setUrl('');
      setSuccessMsg(`Successfully scraped "${data.title || data.url}"`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to scrape the provided URL.');
    } finally {
      setScraping(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setSuccessMsg('');
    setDeletingId(id);
    try {
      await api.delete(`/scrape/${id}`);
      setRecords((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete record.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (item) =>
        item.url?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.metaDescription?.toLowerCase().includes(q)
    );
  }, [records, searchQuery]);

  return (
    <main className="dashboard">
      <section className="scraper-hero">
        <h1>Extract Structured Data from Any URL</h1>
        <p className="subtitle">
          Enter a public webpage URL to extract its title, meta description, H1/H2 headings, and top 20 links.
        </p>

        <form onSubmit={handleScrape} className="scrape-form">
          <input
            type="url"
            required
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={scraping}
            aria-label="Target URL"
          />
          <button type="submit" className="btn btn-primary" disabled={scraping}>
            {scraping ? 'Scraping...' : 'Scrape URL'}
          </button>
        </form>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}
      </section>

      <section className="history-section">
        <div className="history-header">
          <h2>Saved Extractions ({records.length})</h2>
          {records.length > 0 && (
            <input
              type="search"
              className="search-input"
              placeholder="Filter by title or URL..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Filter saved extractions"
            />
          )}
        </div>

        {loadingList ? (
          <div className="empty-state">Loading your scraped records...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="empty-state">
            {records.length === 0
              ? 'No pages scraped yet. Paste a URL above to get started!'
              : 'No saved extractions match your filter.'}
          </div>
        ) : (
          <div className="cards-grid">
            {filteredRecords.map((item) => (
              <ScrapedCard
                key={item._id}
                item={item}
                onDelete={handleDelete}
                deleting={deletingId === item._id}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
