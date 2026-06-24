import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';
import DocumentationTab from '../components/DocumentationTab';
import SitePlansTab from '../components/SitePlansTab';
import SummariesTab from '../components/SummariesTab';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function ProjectDetail({ user, token }) {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchProject();
  }, [projectId, token]);

  const fetchProject = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProject(response.data);
    } catch (err) {
      setError('Failed to load project');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading project...</div>;
  }

  if (error || !project) {
    return <div className="error-message">{error || 'Project not found'}</div>;
  }

  return (
    <div className="project-detail">
      <div className="project-header">
        <button className="btn-secondary" onClick={() => navigate('/')}>
          <ArrowLeft size={20} /> Back
        </button>
        <div>
          <h1>{project.name}</h1>
          <p>{project.description}</p>
          <p className="location">📍 {project.location}</p>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'documentation' ? 'active' : ''}`}
          onClick={() => setActiveTab('documentation')}
        >
          Documentation
        </button>
        <button
          className={`tab ${activeTab === 'site-plans' ? 'active' : ''}`}
          onClick={() => setActiveTab('site-plans')}
        >
          Site Plans
        </button>
        <button
          className={`tab ${activeTab === 'summaries' ? 'active' : ''}`}
          onClick={() => setActiveTab('summaries')}
        >
          Summaries
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <h2>Project Overview</h2>
            <div className="overview-grid">
              <div className="info-card">
                <h3>Team Members</h3>
                <ul>
                  {project.members.map(member => (
                    <li key={member.id}>
                      {member.user.name} <span className="role">({member.role})</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="info-card">
                <h3>Project Stats</h3>
                <ul>
                  <li>Total uploads: {project.entries.length}</li>
                  <li>Site plans: {project.sitePlans?.length || 0}</li>
                  <li>Lessons learned: {project.lessonsLearned.length}</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'documentation' && (
          <DocumentationTab project={project} user={user} token={token} onUpdate={fetchProject} />
        )}

        {activeTab === 'site-plans' && (
          <SitePlansTab project={project} user={user} token={token} onUpdate={fetchProject} />
        )}

        {activeTab === 'summaries' && (
          <SummariesTab project={project} user={user} token={token} />
        )}
      </div>
    </div>
  );
}

export default ProjectDetail;
