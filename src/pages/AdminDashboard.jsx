
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';

const API = 'http://localhost:5000/api';

const emptyForm = {
  title: '',
  description: '',
  startDate: '',
  endDate: '',
  venue: '',
  category: 'Astronomy',
  badge: 'CLUB EVENT',
  imageUrl: '',
  capacity: '',
};

function toLocalInput(date) {
  if (!date) return '';
  const d = new Date(date);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

function getLifecycle(event) {
  if (event.status === 'cancelled') return 'Cancelled';

  const now = new Date();
  if (new Date(event.endDate) < now) return 'Completed';
  if (new Date(event.startDate) > now) return 'Upcoming';
  return 'Ongoing';
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem('adminToken');
  const admin = JSON.parse(sessionStorage.getItem('adminUser') || '{}');

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [filter, setFilter] = useState('all');

  const logout = () => {
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('adminUser');
    navigate('/admin/login', { replace: true });
  };

  const apiRequest = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem('adminToken');
      sessionStorage.removeItem('adminUser');
      navigate('/admin/login', { replace: true });
      throw new Error('Your admin session has expired. Please log in again.');
    }

    if (!response.ok || data.success === false) {
      throw new Error(data.message || 'Something went wrong.');
    }

    return data;
  }, [token, navigate]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/events/admin/all');
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    if (!token) {
      navigate('/admin/login', { replace: true });
      return;
    }
    loadEvents();
  }, [token, navigate, loadEvents]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const openEditForm = (event) => {
    setEditingId(event._id);
    setForm({
      title: event.title || '',
      description: event.description || '',
      startDate: toLocalInput(event.startDate),
      endDate: toLocalInput(event.endDate),
      venue: event.venue || '',
      category: event.category || 'Astronomy',
      badge: event.badge || 'CLUB EVENT',
      imageUrl: event.imageUrl || '',
      capacity: event.capacity ?? '',
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };
  const handleImageUpload = async (e) => {
  const file = e.target.files?.[0];

  if (!file) return;

  setError('');
  setSuccess('');

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedTypes.includes(file.type)) {
    setError('Only JPG, PNG and WEBP images are allowed.');
    e.target.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setError('Image size must be less than 5 MB.');
    e.target.value = '';
    return;
  }

  const formData = new FormData();
  formData.append('image', file);

  setImageUploading(true);

  try {
    const response = await fetch(`${API}/uploads/image`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
      logout();
      throw new Error('Your admin session has expired. Please log in again.');
    }

    if (!response.ok) {
      throw new Error(data.message || 'Image upload failed.');
    }

    setForm((previous) => ({
      ...previous,
      imageUrl: data.imageUrl,
    }));

    setSuccess('Poster uploaded successfully!');
  } catch (err) {
    setError(err.message);
  } finally {
    setImageUploading(false);
    e.target.value = '';
  }
};

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError('End date cannot be before start date.');
      return;
    }

    const payload = {
      ...form,
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      capacity: form.capacity === '' ? null : Number(form.capacity),
    };

    setSaving(true);

    try {
      if (editingId) {
        await apiRequest(`/events/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess('Event updated successfully.');
      } else {
        await apiRequest('/events', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess('Event created successfully as a draft.');
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (event, status) => {
    setError('');
    setSuccess('');

    try {
      await apiRequest(`/events/${event._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });

      setSuccess(`"${event.title}" status changed to ${status}.`);
      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteEvent = async (event) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${event.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await apiRequest(`/events/${event._id}`, {
        method: 'DELETE',
      });
      setSuccess('Event deleted successfully.');
      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  };

  const counts = {
    all: events.length,
    published: events.filter((e) => e.status === 'published').length,
    upcoming: events.filter(
      (e) => e.status === 'published' && getLifecycle(e) === 'Upcoming'
    ).length,
    completed: events.filter(
      (e) => e.status === 'published' && getLifecycle(e) === 'Completed'
    ).length,
  };

  const filteredEvents = events.filter((event) => {
    if (filter === 'all') return true;
    if (filter === 'upcoming') {
      return event.status === 'published' && getLifecycle(event) === 'Upcoming';
    }
    if (filter === 'completed') {
      return event.status === 'published' && getLifecycle(event) === 'Completed';
    }
    return event.status === filter;
  });

  return (
    <div className="admin-dashboard">
      <header className="admin-topbar">
        <div>
          <span className="admin-eyebrow">ASTRONOMY CLUB</span>
          <h1>Event Management</h1>
          <p>Welcome back, {admin.name || 'Admin'}</p>
        </div>
        <button className="admin-logout" onClick={logout}>Logout</button>
      </header>

      <main className="admin-main">
        <div className="admin-page-heading">
          <div>
            <h2>Dashboard Overview</h2>
            <p>Manage your astronomy club events.</p>
          </div>
          <button className="admin-primary-btn" onClick={openAddForm}>
            + Add New Event
          </button>
        </div>

        <section className="admin-stats">
          <div className="admin-stat">
            <span>Total Events</span>
            <strong>{counts.all}</strong>
          </div>
          <div className="admin-stat">
            <span>Published</span>
            <strong>{counts.published}</strong>
          </div>
          <div className="admin-stat">
            <span>Upcoming</span>
            <strong>{counts.upcoming}</strong>
          </div>
          <div className="admin-stat">
            <span>Completed</span>
            <strong>{counts.completed}</strong>
          </div>
        </section>

        {error && <div className="admin-message admin-error">{error}</div>}
        {success && <div className="admin-message admin-success">{success}</div>}

        {showForm && (
          <section className="admin-form-panel">
            <div className="admin-form-heading">
              <h2>{editingId ? 'Edit Event' : 'Create New Event'}</h2>
              <button className="admin-close-btn" onClick={() => setShowForm(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="admin-event-form">
              <label>
                Event Title *
                <input name="title" value={form.title} onChange={handleFormChange} required maxLength={140} />
              </label>

              <label>
                Description *
                <textarea name="description" value={form.description} onChange={handleFormChange} required maxLength={5000} rows={4} />
              </label>

              <div className="admin-form-grid">
                <label>
                  Start Date & Time *
                  <input type="datetime-local" name="startDate" value={form.startDate} onChange={handleFormChange} required />
                </label>
                <label>
                  End Date & Time *
                  <input type="datetime-local" name="endDate" value={form.endDate} onChange={handleFormChange} required />
                </label>
                <label>
                  Venue *
                  <input name="venue" value={form.venue} onChange={handleFormChange} required maxLength={240} />
                </label>
                <label>
                  Category
                  <input name="category" value={form.category} onChange={handleFormChange} maxLength={60} />
                </label>
                <label>
                  Badge
                  <input name="badge" value={form.badge} onChange={handleFormChange} maxLength={40} />
                </label>
                <label>
                  Capacity
                  <input type="number" name="capacity" min="1" value={form.capacity} onChange={handleFormChange} />
                </label>
              </div>

              <label>
  Upload Event Poster
  <input
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={handleImageUpload}
    disabled={imageUploading || saving}
  />
</label>

{imageUploading && (
  <p className="admin-form-note">Uploading poster...</p>
)}

{form.imageUrl && (
  <div className="admin-image-preview">
    <p>Poster Preview</p>
    <img
      src={form.imageUrl}
      alt="Event poster preview"
      style={{
        width: '220px',
        maxHeight: '260px',
        objectFit: 'contain',
        borderRadius: '8px',
      }}
    />
    <button
      type="button"
      className="admin-secondary-btn"
      onClick={() =>
        setForm((previous) => ({ ...previous, imageUrl: '' }))
      }
    >
      Remove Poster
    </button>
  </div>
)}

<p className="admin-form-note">
  New events are saved as drafts. Upload JPG, PNG or WEBP images (maximum 5 MB).
  Save the event after uploading its poster.
</p>
              <div className="admin-form-actions">
                <button type="button" className="admin-secondary-btn" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-primary-btn" disabled={saving || imageUploading}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Draft'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="admin-events-panel">
          <div className="admin-events-heading">
            <div>
              <h2>All Events</h2>
              <p>View and manage your club events.</p>
            </div>
            <button className="admin-refresh-btn" onClick={loadEvents}>↻ Refresh</button>
          </div>

          <div className="admin-filters">
            {[
              ['all', 'All Events'],
              ['published', 'Published'],
              ['draft', 'Drafts'],
              ['upcoming', 'Upcoming'],
              ['completed', 'Completed'],
              ['cancelled', 'Cancelled'],
            ].map(([value, label]) => (
              <button
                key={value}
                className={filter === value ? 'active' : ''}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="admin-empty">Loading events...</p>
          ) : filteredEvents.length === 0 ? (
            <p className="admin-empty">No events found in this category.</p>
          ) : (
            <div className="admin-event-list">
              {filteredEvents.map((event) => (
                <article className="admin-event-card" key={event._id}>
                  <div className="admin-event-info">
                    <div className="admin-event-tags">
                      <span className={`admin-status status-${event.status}`}>
                        {event.status}
                      </span>
                      <span className="admin-lifecycle">{getLifecycle(event)}</span>
                    </div>

                    <h3>{event.title}</h3>
                    <p className="admin-event-description">{event.description}</p>
                    <div className="admin-event-meta">
                      <span>📅 {new Date(event.startDate).toLocaleString()}</span>
                      <span>📍 {event.venue}</span>
                    </div>
                  </div>

                  <div className="admin-event-actions">
                    <button className="admin-secondary-btn" onClick={() => openEditForm(event)}>
                      Edit
                    </button>

                    {event.status !== 'published' && (
                      <button className="admin-publish-btn" onClick={() => changeStatus(event, 'published')}>
                        Publish
                      </button>
                    )}

                    {event.status === 'published' && (
                      <button className="admin-secondary-btn" onClick={() => changeStatus(event, 'draft')}>
                        Unpublish
                      </button>
                    )}

                    {event.status !== 'cancelled' && (
                      <button className="admin-cancel-btn" onClick={() => changeStatus(event, 'cancelled')}>
                        Cancel
                      </button>
                    )}

                    <button className="admin-delete-btn" onClick={() => deleteEvent(event)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
