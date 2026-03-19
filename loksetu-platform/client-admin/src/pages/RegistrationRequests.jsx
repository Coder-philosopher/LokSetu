import React, { useEffect, useState, useMemo } from 'react';
import { CheckCircle2, Loader2, RefreshCw, XCircle, UserCheck, MapPin, IdCard, Search, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const RegistrationRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API}/api/v1/admin/registration-requests?status=pending`);
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Could not load registration requests.');
        setRequests([]);
      } else {
        setRequests(data.requests || []);
      }
    } catch (err) {
      setError(`Network error: ${err.message}`);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Filter requests based on search query
  const filteredRequests = useMemo(() => {
    if (!searchQuery.trim()) return requests;
    
    const query = searchQuery.toLowerCase();
    return requests.filter(request => 
      request.full_name.toLowerCase().includes(query) ||
      request.epic_id.toLowerCase().includes(query) ||
      request.constituency_name.toLowerCase().includes(query) ||
      request.lok_sabha_name.toLowerCase().includes(query) ||
      request.mcd_ward.toLowerCase().includes(query)
    );
  }, [requests, searchQuery]);

  const reviewRequest = async (id, action) => {
    setBusyId(id);
    setError('');
    try {
      const response = await fetch(`${API}/api/v1/admin/registration-requests/${id}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: action === 'approve' ? 'Approved by admin panel' : 'Rejected by admin panel' }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || `Could not ${action} request.`);
      } else {
        setRequests((prev) => prev.filter((item) => item.id !== id));
      }
    } catch (err) {
      setError(`Network error: ${err.message}`);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="section-title">Registration Requests</h2>
          <p className="text-sm text-dash-text-secondary mt-2">
            Review and approve pending voter enrollment requests. {filteredRequests.length > 0 && `(${filteredRequests.length} found)`}
          </p>
        </div>

        <button
          onClick={fetchRequests}
          className="btn-secondary text-sm px-4 py-2"
          disabled={loading}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Refresh
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-dash-border bg-white">
          <Search size={18} className="text-dash-text-secondary shrink-0" />
          <input
            type="text"
            placeholder="Search by name, EPIC ID, constituency, or ward..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent outline-none text-dash-text placeholder-dash-text-secondary"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-dash-text-secondary hover:text-dash-text transition"
              aria-label="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="dash-card p-4 border-l-4 border-l-red-500">
          <p className="text-sm font-semibold text-red-600">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="dash-card p-8 flex items-center justify-center gap-2 text-dash-text-secondary">
          <Loader2 size={18} className="animate-spin" />
          Loading requests...
        </div>
      ) : requests.length === 0 ? (
        // No Requests State
        <div className="dash-card p-8 text-center">
          <UserCheck size={28} className="mx-auto text-dash-success mb-3" />
          <p className="font-semibold text-dash-text">No pending requests</p>
          <p className="text-sm text-dash-text-secondary mt-1">All voter registration requests are already reviewed.</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        // No Search Results
        <div className="dash-card p-8 text-center">
          <Search size={28} className="mx-auto text-dash-text-secondary mb-3" />
          <p className="font-semibold text-dash-text">No results found</p>
          <p className="text-sm text-dash-text-secondary mt-1">Try adjusting your search criteria.</p>
        </div>
      ) : (
        // Requests Grid with Improved Cards
        <div className="grid md:grid-cols-2 gap-5">
          {filteredRequests.map((request) => (
            <div 
              key={request.id} 
              className="dash-card p-6 border-t-4 border-t-dash-accent hover:shadow-lg transition-shadow"
            >
              {/* Card Header - Name and Badge */}
              <div className="flex items-start justify-between gap-3 mb-4 pb-4 border-b border-dash-border">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-dash-text">{request.full_name}</h3>
                  <p className="text-xs text-dash-text-secondary mt-1">
                    Submitted {new Date(request.submitted_at).toLocaleDateString()} at {new Date(request.submitted_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <span className="badge-amber text-xs font-semibold whitespace-nowrap">Pending</span>
              </div>

              {/* Card Body - Voter Details */}
              <div className="space-y-3 mb-5">
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <IdCard size={16} className="text-dash-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-dash-text-secondary font-medium">EPIC ID</p>
                    <p className="text-sm font-bold text-dash-text break-all">{request.epic_id}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                  <MapPin size={16} className="text-dash-accent shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-dash-text-secondary font-medium">Address Details</p>
                    <p className="text-sm font-semibold text-dash-text">Vidhan Sabha: {request.constituency_name}</p>
                    <p className="text-sm text-dash-text-secondary">Lok Sabha: {request.lok_sabha_name}</p>
                    <p className="text-sm text-dash-text-secondary">MCD Ward: {request.mcd_ward}</p>
                  </div>
                </div>
              </div>

              {/* Card Footer - Action Buttons */}
              <div className="flex items-center gap-2 pt-4 border-t border-dash-border">
                <button
                  onClick={() => reviewRequest(request.id, 'approve')}
                  disabled={busyId === request.id}
                  className="flex-1 btn-success text-sm px-3 py-2.5 font-medium flex items-center justify-center gap-2"
                  aria-label={`Approve registration for ${request.full_name}`}
                >
                  {busyId === request.id ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                  <span>Accept</span>
                </button>
                <button
                  onClick={() => reviewRequest(request.id, 'reject')}
                  disabled={busyId === request.id}
                  className="flex-1 btn-danger text-sm px-3 py-2.5 font-medium flex items-center justify-center gap-2"
                  aria-label={`Reject registration for ${request.full_name}`}
                >
                  {busyId === request.id ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <XCircle size={15} />
                  )}
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RegistrationRequests;
