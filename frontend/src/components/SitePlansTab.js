import React, { useState } from 'react';
import axios from 'axios';
import { Upload, Download } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function SitePlansTab({ project, user, token, onUpdate }) {
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [sitePlans, setSitePlans] = useState(project.sitePlans || []);

  const canUpload = ['ADMIN', 'CONTRIBUTOR'].includes(
    project.members.find(m => m.userId === user.id)?.role
  );

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', project.id);
      formData.append('name', name || file.name);

      const response = await axios.post(`${API_URL}/site-plans`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setSitePlans([...sitePlans, response.data]);
      setFile(null);
      setName('');
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="site-plans-tab">
      {canUpload && (
        <div className="upload-section">
          <h3>Upload Site Plan/Drawing</h3>
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleUpload} className="upload-form">
            <div className="form-group">
              <label htmlFor="name">Plan Name (optional)</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Site Plan Rev. A"
              />
            </div>

            <div className="form-group">
              <label htmlFor="sitefile">File</label>
              <input
                id="sitefile"
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
                accept=".pdf,.dwg,.jpg,.png"
              />
            </div>

            <button type="submit" disabled={uploading} className="btn-primary">
              <Upload size={20} /> {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </form>
        </div>
      )}

      <div className="plans-section">
        <h3>Site Plans & Drawings ({sitePlans.length})</h3>
        {sitePlans.length === 0 ? (
          <p className="empty">No site plans uploaded yet</p>
        ) : (
          <div className="plans-list">
            {sitePlans.map(plan => (
              <div key={plan.id} className="plan-item">
                <h4>{plan.name}</h4>
                <p className="plan-meta">Version {plan.version}</p>
                <button className="btn-icon" title="Download">
                  <Download size={20} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default SitePlansTab;
