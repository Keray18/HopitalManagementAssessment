'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HistoryRecordsPage() {
  const { id } = useParams();
  const { API_BASE_URL, token } = useAuth();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const run = async () => {
      try {
        if (!token) {
          setError('Not authenticated.');
          return;
        }

        const res = await fetch(`${API_BASE_URL}/patients/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          throw new Error('Failed to load patient history.');
        }

        const data = await res.json();
        setPatient(data);
        setError('');
      } catch (e) {
        setError(e.message || 'Failed to load patient history.');
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [id, API_BASE_URL, token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Loading patient record...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-sm text-rose-600 font-semibold">{error}</p>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Patient not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 sm:p-10 max-w-4xl mx-auto">
      <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mb-6">
        Clinical Record: {patient.name}
      </h1>

      <div className="glass p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="text-sm text-slate-600 dark:text-slate-300">
          <div>Gender: {patient.gender}</div>
          <div>Contact: {patient.phoneNumber}</div>
          {patient.email ? <div>Email: {patient.email}</div> : null}
        </div>

        <div className="pt-2">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
            Medical History
          </h2>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 leading-6 whitespace-pre-wrap">
            {patient.medicalHistory ? patient.medicalHistory : 'No medical history provided.'}
          </p>
        </div>
      </div>
    </div>
  );
}

