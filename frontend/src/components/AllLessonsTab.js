import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function AllLessonsTab({ user, token }) {
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterTag, setFilterTag] = useState('');

  useEffect(() => {
    fetchAllLessons();
  }, [token]);

  const fetchAllLessons = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/lessons-learned/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLessons(response.data);
    } catch (err) {
      setError('Failed to load lessons');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLessons = lessons.filter(lesson => {
    const matchesSearch = lesson.insight.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         lesson.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         lesson.project.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !filterCategory || lesson.category === filterCategory;
    const matchesTag = !filterTag || (lesson.tags && lesson.tags.includes(filterTag));

    return matchesSearch && matchesCategory && matchesTag;
  });

  const allCategories = [...new Set(lessons.map(l => l.category))];
  const allTags = [...new Set(lessons.flatMap(l => l.tags || []))];

  if (loading) {
    return <div className="loading">Loading lessons learned...</div>;
  }

  return (
    <div className="all-lessons-tab">
      <div className="lessons-header">
        <h2>Company-Wide Lessons Learned</h2>
        <p className="subtitle">Knowledge base from all projects</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="filters-section">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search lessons, projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="filter-select"
        >
          <option value="">All Categories</option>
          {allCategories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          value={filterTag}
          onChange={(e) => setFilterTag(e.target.value)}
          className="filter-select"
        >
          <option value="">All Tags</option>
          {allTags.map(tag => (
            <option key={tag} value={tag}>{tag}</option>
          ))}
        </select>
      </div>

      <div className="lessons-list">
        <h3>Results ({filteredLessons.length})</h3>
        {filteredLessons.length === 0 ? (
          <p className="empty">
            {lessons.length === 0 ? 'No lessons learned yet' : 'No lessons match your filters'}
          </p>
        ) : (
          <div className="lessons-grid">
            {filteredLessons.map(lesson => (
              <div key={lesson.id} className="lesson-card">
                <div className="lesson-header">
                  <span className="lesson-category">{lesson.category}</span>
                  <span className="project-tag">{lesson.project.name}</span>
                </div>
                <h4>{lesson.insight}</h4>
                {lesson.tags && lesson.tags.length > 0 && (
                  <div className="tags">
                    {lesson.tags.map(tag => (
                      <span key={tag} className="tag">{tag}</span>
                    ))}
                  </div>
                )}
                <p className="lesson-meta">By {lesson.user.name}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AllLessonsTab;
