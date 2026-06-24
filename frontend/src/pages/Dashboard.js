import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Plus, Calendar, MapPin } from 'lucide-react';
import CreateProjectModal from '../components/CreateProjectModal';
import AllLessonsTab from '../components/AllLessonsTab';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Dashboard({ user, token }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTab, setActiveTab] = useState('projects');

  useEffect(() => {
    fetchProjects();
  }, [token]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/projects`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProjects(response.data);
    } catch (err) {
      setError('Failed to load projects');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleProjectCreated = (newProject) => {
    setProjects([...projects, newProject].sort((a, b) => a.name.localeCompare(b.name)));
    setShowCreateModal(false);
  };

  if (loading) {
    return <div className="loading">Loading projects...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-tabs">
        <button
          className={`tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => { setActiveTab('projects'); setShowCreateModal(false); }}
        >
          Projects
        </button>
        <button
          className={`tab-btn ${activeTab === 'lessons' ? 'active' : ''}`}
          onClick={() => setActiveTab('lessons')}
        >
          All Lessons Learned
        </button>
      </div>

      {activeTab === 'projects' ? (
        <>
      <div className="dashboard-header">
        <div>
          <h1>Projects</h1>
          <p>All projects in alphabetical order</p>
        </div>
        {['ADMIN', 'PROJECT_MANAGER'].includes(user.role) && (
          <button
            className="btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={20} /> New Project
          </button>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="projects-grid">
        {projects.length === 0 ? (
          <div className="empty-state">
            <p>No projects yet</p>
            {['ADMIN', 'PROJECT_MANAGER'].includes(user.role) && (
              <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
                Create your first project
              </button>
            )}
          </div>
        ) : (
          projects.map(project => (
            <Link key={project.id} to={`/project/${project.id}`} className="project-card">
              <h3>{project.name}</h3>
              <p className="description">{project.description}</p>
              <div className="project-meta">
                <div className="meta-item">
                  <MapPin size={16} />
                  <span>{project.location}</span>
                </div>
                {project.startDate && (
                  <div className="meta-item">
                    <Calendar size={16} />
                    <span>{new Date(project.startDate).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
              <div className="project-stats">
                <span>{project._count.entries} files</span>
                <span>{project._count.lessonsLearned} lessons</span>
              </div>
            </Link>
          ))
        )}
      </div>

      {showCreateModal && (
        <CreateProjectModal
          token={token}
          onClose={() => setShowCreateModal(false)}
          onCreated={handleProjectCreated}
        />
      )}
        </>
      ) : (
        <AllLessonsTab user={user} token={token} />
      )}
    </div>
  );
}

export default Dashboard;
