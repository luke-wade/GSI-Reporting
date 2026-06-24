import React, { useState } from 'react';
import axios from 'axios';
import { Upload, Download, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function DocumentationTab({ project, user, token, onUpdate }) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('PHOTO');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const canUpload = ['ADMIN', 'CONTRIBUTOR'].includes(
    project.members.find(m => m.userId === user.id)?.role
  );

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title) {
      setError('Please select a file and enter a title');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', project.id);
      formData.append('title', title);
      formData.append('type', type);
      formData.append('description', description);
      formData.append('personName', user.name);
      formData.append('personRole', user.role);

      await axios.post(`${API_URL}/entries`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setFile(null);
      setTitle('');
      setType('PHOTO');
      setDescription('');
      onUpdate();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="documentation-tab">
      {canUpload && (
        <div className="upload-section">
          <h3>Upload File</h3>
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleUpload} className="upload-form">
            <div className="form-group">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter file title"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="type">Type</label>
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="PHOTO">Photo</option>
                  <option value="FORM">Form</option>
                  <option value="DOCUMENT">Document</option>
                  <option value="DRAWING">Drawing</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="file">File</label>
                <input
                  id="file"
                  type="file"
                  onChange={handleFileChange}
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description">Description (optional)</label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add optional notes"
                rows="3"
              />
            </div>

            <button type="submit" disabled={uploading} className="btn-primary">
              <Upload size={20} /> {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </form>
        </div>
      )}

      <div className="entries-section">
        <h3>Project Files ({project.entries.length})</h3>
        {project.entries.length === 0 ? (
          <p className="empty">No files uploaded yet</p>
        ) : (
          <div className="entries-list">
            {project.entries.map(entry => (
              <div key={entry.id} className="entry-item">
                <div className="entry-info">
                  <h4>{entry.title}</h4>
                  <p className="entry-meta">
                    <span className="type-badge">{entry.type}</span>
                    <span>By {entry.personName} ({entry.personRole})</span>
                    <span className="date">
                      {formatDistanceToNow(new Date(entry.uploadedAt), { addSuffix: true })}
                    </span>
                  </p>
                  {entry.description && <p className="description">{entry.description}</p>}
                </div>
                {entry.fileKey && (
                  <button className="btn-icon" title="Download">
                    <Download size={20} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default DocumentationTab;
