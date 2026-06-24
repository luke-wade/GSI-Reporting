import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileText, RefreshCw } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function SummariesTab({ project, user, token }) {
  const [summaries, setSummaries] = useState(project.summaries || []);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const isAdmin = project.members.find(m => m.userId === user.id)?.role === 'ADMIN';

  const handleGenerateSummaries = async () => {
    setGenerating(true);
    setError('');

    try {
      const response = await axios.post(
        `${API_URL}/summaries/${project.id}/auto-generate`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSummaries([...summaries, ...response.data.summaries]);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate summaries');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="summaries-tab">
      {isAdmin && (
        <div className="summary-actions">
          <button
            className="btn-primary"
            onClick={handleGenerateSummaries}
            disabled={generating}
          >
            <RefreshCw size={20} /> {generating ? 'Generating...' : 'Auto-Generate Summaries'}
          </button>
        </div>
      )}

      {error && <div className="error-message">{error}</div>}

      <div className="summaries-list">
        <h3>PMO Summaries ({summaries.length})</h3>
        {summaries.length === 0 ? (
          <p className="empty">No summaries generated yet</p>
        ) : (
          <div className="summary-items">
            {summaries.map(summary => (
              <div key={summary.id} className="summary-item">
                <div className="summary-header">
                  <h4>
                    <FileText size={20} />
                    {summary.period} Summary
                  </h4>
                  <span className="period-range">
                    {new Date(summary.startDate).toLocaleDateString()} - {new Date(summary.endDate).toLocaleDateString()}
                  </span>
                </div>
                <div className="summary-content" dangerouslySetInnerHTML={{ __html: summary.summaryHtml }} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default SummariesTab;
