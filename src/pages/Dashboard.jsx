import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const [profile, setProfile] = useState(null);
  const [orgName, setOrgName] = useState('');
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchUserAndData();
  }, []);

  const fetchUserAndData = async () => {
    setLoading(true);
    setError(null);

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      navigate('/');
      return;
    }

    console.log('User ID:', user.id);

    // Fetch profile
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Profile error:', profileError);
      setError('Failed to load profile');
      setLoading(false);
      return;
    }
    console.log('Profile data:', profileData);
    setProfile(profileData);

    // Fetch organization name
    if (profileData.organization_id) {
      console.log('Fetching org for id:', profileData.organization_id);
      const { data: orgData, error: orgError } = await supabase
        .from('organizations')
        .select('name')
        .eq('id', profileData.organization_id)
        .single();
      
      if (orgError) {
        console.error('Org fetch error:', orgError);
        setOrgName('Error loading org');
      } else {
        console.log('Org name:', orgData?.name);
        setOrgName(orgData?.name || 'Not found');
      }
    } else {
      console.warn('No organization_id in profile');
      setOrgName('No org ID');
    }

    // Fetch activities
    let query = supabase.from('activities').select('*');
    if (profileData.role === 'user') {
      query = query.eq('user_id', user.id);
    }
    const { data: activitiesData } = await query;
    setActivities(activitiesData || []);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontSize: '1.25rem'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid white', borderTop: '3px solid transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          Loading dashboard...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fef08a'
      }}>
        Error: {error}
      </div>
    );
  }

  if (!profile) return null;

  const totalAmount = activities.reduce((sum, act) => sum + act.amount, 0);
  const recordCount = activities.length;
  const avgAmount = recordCount ? (totalAmount / recordCount).toFixed(2) : 0;

  const lineDataMap = new Map();
  activities.forEach(act => {
    const date = act.date;
    lineDataMap.set(date, (lineDataMap.get(date) || 0) + act.amount);
  });
  const lineData = Array.from(lineDataMap.entries())
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const barDataMap = new Map();
  activities.forEach(act => {
    const cat = act.category;
    barDataMap.set(cat, (barDataMap.get(cat) || 0) + act.amount);
  });
  const barData = Array.from(barDataMap.entries()).map(([category, amount]) => ({ category, amount }));

  const subtitle = profile.role === 'admin'
    ? `Organization: ${orgName || 'Not assigned'} • All company data`
    : `Your personal data only`;

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' }}>
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '1.5rem 2rem',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.875rem', fontWeight: '700' }}>📊 Dashboard</h1>
            <p style={{ margin: '0.25rem 0 0', opacity: 0.9, fontSize: '0.875rem' }}>
              Welcome, <strong>{profile.full_name}</strong> ({profile.role === 'admin' ? 'Admin' : 'User'}) • {subtitle}
            </p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: 'white',
              padding: '0.5rem 1.25rem',
              borderRadius: '2rem',
              fontSize: '0.875rem',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = 'rgba(255,255,255,0.3)';
              e.target.style.transform = 'scale(1.02)';
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = 'rgba(255,255,255,0.2)';
              e.target.style.transform = 'scale(1)';
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          <div style={{
            background: 'rgba(255,255,255,0.9)',
            backdropFilter: 'blur(10px)',
            borderRadius: '1rem',
            padding: '1.5rem',
            boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
            transition: 'transform 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.875rem', color: '#4b5563', textTransform: 'uppercase' }}>Total Revenue</h3>
            <p style={{ margin: 0, fontSize: '2.25rem', fontWeight: '800', color: '#1f2937' }}>${totalAmount.toFixed(2)}</p>
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.9)',
            backdropFilter: 'blur(10px)',
            borderRadius: '1rem',
            padding: '1.5rem',
            boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
            transition: 'transform 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.875rem', color: '#4b5563', textTransform: 'uppercase' }}>Transactions</h3>
            <p style={{ margin: 0, fontSize: '2.25rem', fontWeight: '800', color: '#1f2937' }}>{recordCount}</p>
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.9)',
            backdropFilter: 'blur(10px)',
            borderRadius: '1rem',
            padding: '1.5rem',
            boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
            transition: 'transform 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.875rem', color: '#4b5563', textTransform: 'uppercase' }}>Average Value</h3>
            <p style={{ margin: 0, fontSize: '2.25rem', fontWeight: '800', color: '#1f2937' }}>${avgAmount}</p>
          </div>
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(10px)',
          borderRadius: '1rem',
          padding: '1.5rem',
          marginBottom: '2rem',
          boxShadow: '0 8px 20px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.25rem', fontWeight: '600' }}>📈 Trend Over Time</h2>
          {lineData.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#4b5563" />
                <YAxis stroke="#4b5563" />
                <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '0.5rem', border: 'none' }} />
                <Legend />
                <Line type="monotone" dataKey="amount" stroke="#8b5cf6" strokeWidth={3} name="Amount ($)" dot={{ fill: '#8b5cf6', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(10px)',
          borderRadius: '1rem',
          padding: '1.5rem',
          boxShadow: '0 8px 20px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.25rem', fontWeight: '600' }}>📊 Comparison by Category</h2>
          {barData.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="category" stroke="#4b5563" />
                <YAxis stroke="#4b5563" />
                <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '0.5rem', border: 'none' }} />
                <Legend />
                <Bar dataKey="amount" fill="#10b981" name="Amount ($)" radius={[8,8,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}