import React, { useState } from 'react';
import axios from 'axios';
import { Plus, Search } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function LessonsLearnedTab({ project, user, token }) {
  const [lessons, setLessons] = useState(project.lessonsLearned || []);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    insight: '',
    category: '',
    tags: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canCreate = ['ADMIN', 'CONTRIBUTOR'].includes(
    project.members.find(m => m.userId === user.id)?.role
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.insight || !formData.category) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/lessons-learned`, {
        projectId: project.id,
        insight: formData.insight,
        category: formData.category,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : []
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setLessons([...lessons, response.data]);
      setFormData({ insight: '', category: '', tags: '' });
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create lesson');
    } finally {
      setLoading(false);
    }
  };

  const filteredLessons = lessons.filter(lesson =>
    lesson.insight.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lesson.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="lessons-tab">
      <div className="lessons-header">
        {canCreate && (
          <button
            className="btn-primary"
            onClick={() => setShowForm(!showForm)}
          >
            <Plus size={20} /> New Lesson
          </button>
        )}
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search lessons..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {showForm && (
        <div className="form-section">
          <h3>Capture Field Insight</h3>
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleSubmit} className="lesson-form">
            <div className="form-group">
              <label htmlFor="insight">Insight</label>
              <textarea
                id="insight"
                value={formData.insight}
                onChange={(e) => setFormData({ ...formData, insight: e.target.value })}
                placeholder="Describe the field insight or improvement discovered"
                rows="4"
              />
            </div>

            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="">Select a category</option>
                <option value="Best Practice">Best Practice</option>
                <option value="Issue Resolved">Issue Resolved</option>
                <option value="Process Improvement">Process Improvement</option>
                <option value="Safety">Safety</option>
                <option value="Quality">Quality</option>
                <option value="Cost Saving">Cost Saving</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tags">Tags (comma-separated, optional)</label>
              <input
                id="tags"
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="e.g., foundation, drilling, inspection"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : 'Save Lesson'}
            </button>
          </form>
        </div>
      )}

      <div className="lessons-list">
        <h3>Lessons Learned ({filteredLessons.length})</h3>
        {filteredLessons.length === 0 ? (
          <p className="empty">No lessons learned yet</p>
        ) : (
          <div className="lessons-grid">
            {filteredLessons.map(lesson => (
              <div key={lesson.id} className="lesson-card">
                <div className="lesson-category">{lesson.category}</div>
                <h4>{lesson.insight}</h4>
                {lesson.tags && lesson.tags.length > 0 && (
                  <div className="tags">
                    {lesson.tags.map(tag => (
                      <span key={tag} className="tag">{tag}</span>
                    ))}
                  </div>
                )}
                <p className="lesson-author">By {lesson.user.name}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default LessonsLearnedTab;
