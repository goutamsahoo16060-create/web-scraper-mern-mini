import { useState } from 'react';

export default function ScrapedCard({ item, onDelete, deleting }) {
  const [activeTab, setActiveTab] = useState('headings');
  const [expanded, setExpanded] = useState(false);

  const headings = item.headings || [];
  const links = item.links || [];
  const formattedDate = item.scrapedAt
    ? new Date(item.scrapedAt).toLocaleString()
    : 'Just now';

  return (
    <article className="scrape-card">
      <div className="scrape-card-header">
        <div className="scrape-card-title-group">
          <h3 className="scrape-title">{item.title || 'Untitled Page'}</h3>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="scrape-url"
          >
            {item.url}
          </a>
        </div>

        <div className="scrape-card-actions">
          <span className="timestamp">{formattedDate}</span>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(item._id)}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

      {item.metaDescription ? (
        <p className="meta-description">{item.metaDescription}</p>
      ) : (
        <p className="meta-description muted">No meta description found.</p>
      )}

      <div className="scrape-stats">
        <button
          type="button"
          className={`pill-btn ${expanded && activeTab === 'headings' ? 'active' : ''}`}
          onClick={() => {
            if (expanded && activeTab === 'headings') {
              setExpanded(false);
            } else {
              setActiveTab('headings');
              setExpanded(true);
            }
          }}
        >
          Headings ({headings.length})
        </button>

        <button
          type="button"
          className={`pill-btn ${expanded && activeTab === 'links' ? 'active' : ''}`}
          onClick={() => {
            if (expanded && activeTab === 'links') {
              setExpanded(false);
            } else {
              setActiveTab('links');
              setExpanded(true);
            }
          }}
        >
          Top Links ({links.length})
        </button>
      </div>

      {expanded && (
        <div className="scrape-details">
          {activeTab === 'headings' && (
            headings.length > 0 ? (
              <ul className="headings-list">
                {headings.map((heading, idx) => (
                  <li key={`${item._id}-h-${idx}`}>{heading}</li>
                ))}
              </ul>
            ) : (
              <p className="empty-subtext">No H1 or H2 headings found on this page.</p>
            )
          )}

          {activeTab === 'links' && (
            links.length > 0 ? (
              <ul className="links-list">
                {links.map((link, idx) => (
                  <li key={`${item._id}-l-${idx}`}>
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      <span className="link-text">{link.text || link.href}</span>
                      <span className="link-href">{link.href}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-subtext">No links extracted from this page.</p>
            )
          )}
        </div>
      )}
    </article>
  );
}
